const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const multer = require("multer");
const path = require("path");
const i18n = require("i18n");
const fs = require("fs");

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "change-me-in-production";
const UPLOAD_DIR = path.join(__dirname, "public");
const USERS_PATH = path.join(__dirname, "users.json");

if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

let users = [];
if (fs.existsSync(USERS_PATH)) {
    users = JSON.parse(fs.readFileSync(USERS_PATH, "utf8"));
} else {
    console.warn("users.json not found — copy users.example.json to users.json to enable logins.");
}

const app = express();
app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/preview", express.static(UPLOAD_DIR));

i18n.configure({
    locales: ["de", "en", "pl", "fr"],
    directory: path.join(__dirname, "locales"),
    defaultLocale: "en",
    fallback: "en",
    cookie: "lang",
    objectNotation: true,
});
i18n.autoReload = true;
app.use(i18n.init);

const extractToken = (req) => {
    if (req.cookies.token) return req.cookies.token;
    const authHeader = req.header("authorization");
    if (!authHeader) return null;
    return authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
};

const generateToken = (username) => {
    return jwt.sign({ username }, JWT_SECRET, { expiresIn: "7d" });
};

const verifyToken = (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        return res.sendStatus(401);
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.sendStatus(403);
        }
        req.user = decoded;
        next();
    });
};

const hasValidToken = (req) => {
    const token = extractToken(req);
    if (!token) return false;
    try {
        jwt.verify(token, JWT_SECRET);
        return true;
    } catch {
        return false;
    }
};

const requireAuth = (req, res, next) => {
    if (hasValidToken(req)) {
        return next();
    }
    return res.redirect("/login");
};

const IMAGE_REGEX = /\.(jpe?g|png|gif)$/i;

const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
        const safeName = path.basename(file.originalname).replace(/\s+/g, "_");
        cb(null, safeName);
    },
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (!IMAGE_REGEX.test(file.originalname)) {
            req.fileValidationError = "Only image files are allowed!";
            return cb(null, false);
        }
        cb(null, true);
    },
});

// Routes
app.get("/", requireAuth, (req, res) => {
    res.render("pages/index");
});

app.get("/login", (req, res) => {
    if (!hasValidToken(req)) {
        return res.render("pages/login");
    }
    return res.redirect("/");
});

app.post("/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.sendStatus(400);
    }
    if (username.toString().length > 32 || password.toString().length > 64) {
        return res.status(400).json({ message: "Invalid data length!" });
    }

    const user = users.find((u) => u.username === username);
    if (!user) {
        return res.sendStatus(401);
    }

    bcrypt.compare(password, user.password, (err, result) => {
        if (err) {
            console.error(err);
            return res.sendStatus(500);
        }
        if (!result) {
            return res.sendStatus(401);
        }
        const token = generateToken(username);
        res.cookie("token", token, { httpOnly: true, sameSite: "lax" });
        return res.redirect("/");
    });
});

app.post("/logout", verifyToken, (req, res) => {
    res.clearCookie("token");
    return res.redirect("/login");
});

app.get("/getFiles", verifyToken, (req, res) => {
    fs.readdir(UPLOAD_DIR, (err, files) => {
        if (err) {
            console.error("Could not list the directory.", err);
            return res.status(500).json({ message: "Could not list files." });
        }
        const imageUrls = files
            .filter((file) => IMAGE_REGEX.test(file))
            .map((file) => `preview/${file}`);
        return res.status(200).json(imageUrls);
    });
});

app.get("/upload", requireAuth, (req, res) => {
    res.render("pages/upload", {
        msg: req.header("msg") || null,
    });
});

app.post("/upload", verifyToken, upload.single("image"), (req, res) => {
    if (req.fileValidationError) {
        return res.status(400).json({ message: req.fileValidationError });
    }
    if (!req.file) {
        return res.status(400).json({ message: "File not detected!" });
    }
    return res.status(200).json({
        message: `Image uploaded - /preview/${req.file.filename}`,
        url: `/preview/${req.file.filename}`,
    });
});

const handleDelete = (req, res) => {
    const safeName = path.basename(req.params.filename);
    const targetPath = path.join(UPLOAD_DIR, safeName);

    fs.unlink(targetPath, (err) => {
        if (err) {
            return res.status(404).json({ message: "File not found." });
        }
        return res.status(200).json({ message: `File ${safeName} deleted!` });
    });
};

app.delete("/delete/:filename", verifyToken, handleDelete);
app.post("/delete/:filename", verifyToken, handleDelete);

app.get("/preview/", (req, res) => {
    return res.status(404).json({ message: "Parameter missing!" });
});

app.get("/language/:locale", (req, res) => {
    const locale = req.params.locale.toLowerCase();
    if (i18n.getLocales().includes(locale)) {
        res.cookie("lang", locale);
    }
    return res.redirect("back");
});

app.use((err, req, res, next) => {
    console.error(err);
    return res.status(500).redirect("/");
});

app.listen(PORT, () => {
    console.log(`Server is running on http://127.0.0.1:${PORT}`);
});
