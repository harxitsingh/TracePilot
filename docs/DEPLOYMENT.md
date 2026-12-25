# TracePilot Deployment Preparation Guide

TracePilot is **prepared for production deployment** — no hosting account has been created, no paid service purchased, no live deployment executed, and the SDK is not published to npm.

---

## 1. Recommended Low-Cost Architecture

| Layer | Recommended Host | Config File | Notes |
| --- | --- | --- | --- |
| **Frontend** (`frontend/`) | **Vercel** (or Netlify) | [`frontend/vercel.json`](../frontend/vercel.json) | Static Vite build with SPA rewrite `/(.*) -> /index.html` so direct refreshes on `/dashboard/*` work. |
| **Backend** (`backend/`) | **Render** (or Railway) | [`render.yaml`](../render.yaml) | Persistent Node.js server required for **Socket.IO WebSockets** and the **60s alert scheduler**. |
| **Database** | **MongoDB Atlas** | — | Keep separate DBs (`tracepilot` vs `tracepilot_shop_example`). Use an IP access rule matching your backend host's egress IPs. |

> [!NOTE]
> Free hosting tiers often sleep on inactivity and have resource limits. Verify current pricing and quotas directly with Vercel/Render/Railway/Atlas before deploying. A sleeping backend pauses the in-process alert scheduler and drops active Socket.IO connections until the next wake-up request.

---

## 2. Required Environment Variables

### Backend (`backend/`) — never commit `.env`
| Variable | Production Requirement | Description |
| --- | --- | --- |
| `NODE_ENV` | `production` | Enables `trust proxy`, `Secure` cookies, production env validation, and hides stack traces in error responses. |
| `PORT` | Assigned by host (fallback `5000`) | Listening port. |
| `MONGO_URI` | Required | MongoDB Atlas SRV URI pointing to database `tracepilot`. |
| `JWT_SECRET` | Required (`>= 32` chars) | Generate via `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `CLIENT_URL` | Required | Exact HTTPS frontend origin (no trailing slash, no wildcard `*`). Used for CORS & CSRF origin check. |
| `COOKIE_SAME_SITE` | `strict` (same-site) or `none` (cross-domain) | `render.yaml` sets `none` for separate Vercel + Render domains. Requires HTTPS (`secure: true`). |

### Frontend (`frontend/`) — only non-secret public variables
| Variable | Example | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://tracepilot-api.onrender.com/api` | Used by both Axios (`api.js`) and Socket.IO (`socket.js` strips trailing `/api`). **Never put secrets in `VITE_*` variables.** |

---

## 3. Cross-Origin Authentication & Cookies

TracePilot keeps JWTs strictly inside **HTTP-only cookies** (never `localStorage`).

- **Same-site custom domains** (recommended, e.g., `app.example.com` + `api.example.com`): Set `COOKIE_SAME_SITE=strict` (or `lax`). Immune to third-party cookie blocking in Safari/Chrome.
- **Different hosting domains** (e.g., `*.vercel.app` + `*.onrender.com`): Set `COOKIE_SAME_SITE=none` (automatically enforces `secure: true`). Note that browsers with strict third-party cookie blocking (e.g., Safari ITP, Chrome Incognito) may block cross-site cookies; prefer same-site custom domains whenever possible.
- **CORS & CSRF**: `backend/server.js` allows only the exact `CLIENT_URL` with `credentials: true` (never `*`).

---

## 4. Build, Start & Health Check

- **Backend**: Root `backend/`, Build `npm install`, Start `npm start`, Health check `GET /api/health` (expects HTTP `200` + `{ "status": "ok" }`).
- **Frontend**: Root `frontend/`, Build `npm run build`, Output `dist/`.
- **Production hardening included in `backend/server.js`**:
  - `app.set('trust proxy', 1)` when `NODE_ENV=production` (accurate client IPs for `express-rate-limit` & proxy HTTPS detection).
  - Startup `validateEnv()` exits early if `JWT_SECRET` (<32 chars), `MONGO_URI`, or `CLIENT_URL` is missing in production.
  - Graceful `SIGTERM` / `SIGINT` shutdown stops the alert scheduler, closes Socket.IO, closes HTTP server, and closes Mongoose (10s fallback timeout).
  - Stack traces are omitted from API error responses outside `development`.

---

## 5. SDK Distribution Readiness (`sdk/`)

- `sdk/package.json` includes `"files": ["index.js", "README.md"]` and `"private": true`.
- Verified via `npm pack --dry-run`: tarball contains **only 3 files** (`README.md`, `index.js`, `package.json` — `5.1 kB` packed, `14.7 kB` unpacked; `tests/` excluded).
- Still **NOT published to npm**. To distribute later: remove `"private": true`, verify scoped package name availability on npm, confirm Node `>=18`, test install from tarball, and publish explicitly.

---

## 6. Post-Deploy Smoke Test Checklist

1. `GET https://<api-host>/api/health` returns HTTP `200`.
2. Open frontend URL → confirm zero console errors and direct refresh on `/login` and `/docs` works (SPA rewrite).
3. Register a temporary account → refresh page → confirm session persists via cookie.
4. Create a project → generate an API key → verify `POST /api/ingest/events` returns `202`.
5. Confirm live Socket.IO event arrives in Live Requests.
6. Delete the temporary account/project after smoke testing.

## 7. Common Errors & Rollback

- **Cookie not sent / stuck on Login**: Check `CLIENT_URL` matches exact frontend origin (no trailing `/`), HTTPS enabled, and `COOKIE_SAME_SITE=none` if on different domains.
- **Socket.IO fails to connect**: Confirm host supports WebSockets and `VITE_API_BASE_URL` uses `https://` (ends in `/api`).
- **Atlas connection timeout**: Verify backend host egress IPs are allowed in Atlas IP Access List and `MONGO_URI` is URL-encoded.
- **Rollback**: Redeploy the previous healthy commit/release in Vercel and Render dashboards (no destructive database migrations exist in TracePilot).
