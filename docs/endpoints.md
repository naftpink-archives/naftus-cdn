# Endpoints

## Auth

- `POST /login` — authenticates with `username` and `password` and sets an `HttpOnly` JWT cookie (`token`).
- `POST /logout` — clears the `token` cookie (requires auth).

## Images

- `GET /preview/:filename` — public static image preview (no auth).
- `GET /getFiles` — returns a JSON list of uploaded image preview paths (requires auth via `token` cookie or `Authorization: Bearer <token>`).
- `POST /upload` — uploads a single image file under field `image` (`jpg`, `jpeg`, `png`, `gif`; requires auth).
- `DELETE /delete/:filename` (or `POST /delete/:filename`) — deletes an uploaded image (requires auth).

## Localization

- `GET /language/:locale` — sets the `lang` cookie (`en`, `pl`, `de`, `fr`) and redirects back.
