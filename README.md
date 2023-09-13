# naftus-cdn

> **Archived project** — A simple Express + EJS image hosting app with ShareX support and multi-language UI (`en`, `pl`, `de`, `fr`), originally created in September 2023.

## Features

- JWT cookie & `Authorization` header authentication (bcrypt-hashed passwords)
- Web uploader and ShareX-compatible `POST /upload` endpoint
- Image gallery (`GET /getFiles`) and static previews (`/preview/:filename`)
- Multi-language UI via `i18n` (`en`, `pl`, `de`, `fr`)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `users.example.json` to `users.json` and add a bcrypt-hashed password for your user(s).
3. Set `JWT_SECRET` (and optionally `PORT`) in your environment, then start the server:
   ```bash
   JWT_SECRET="your-secret" npm start
   ```

## Documentation

- [Endpoints](docs/endpoints.md)
