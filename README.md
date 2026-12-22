# TracePilot

**TracePilot** is a real-time Application Performance Monitoring (APM) platform designed for **Node.js and Express.js** applications.

## Project Status

- **Phase 1 — Frontend UI & Demo Workspace:** **COMPLETE**
  - React 18 + Vite + Tailwind CSS + React Router DOM + Axios + Recharts + Lucide React
  - Landing page, auth UI, collapsible dashboard, charts, live request simulation, deployments comparison, alerts, projects, API keys, settings, and documentation
  - Isolated **ShopAPI** Demo Mode (mock telemetry only)
- **Phase 2 — MERN Backend, MongoDB Atlas & Secure Authentication:** **COMPLETE & VERIFIED**
  - Node.js + Express.js (ES modules) + **MongoDB Atlas** (`db: tracepilot`) + **Mongoose 9.13.6**
  - Real registration, login, logout, current-user check, profile update, and password change with session invalidation
  - Passwords hashed with `bcryptjs` (never returned in API responses)
  - JWT stored inside **HTTP-only cookies** (`HttpOnly`, `SameSite`, `Secure` in production)
  - Restricted CORS with `withCredentials: true`, CSRF origin verification, auth rate limiting, and centralized error handling
  - Verified against live MongoDB Atlas (`18/18` checks passed, temp test accounts cleaned up)
  - `npm audit`: **`0 vulnerabilities`** in both `server/` and `client/`
- **Phase 3 — Projects, API Keys, Telemetry Ingestion & `@tracepilot/express` SDK:** *Planned (not started)*

---

## Key Features

- **Landing Page**: Dark developer-focused homepage with hero, copyable planned install command, interactive Recharts dashboard preview (`ShopAPI`), feature cards with miniature charts, workflow steps, SDK code preview, Version 1.0 → 2.0 comparison teaser, FAQ accordion, and footer.
- **Authentication**: Split-screen Login and Register connected to real Express + MongoDB Atlas APIs with 8-character password validation, show/hide password toggle, loading states, and error handling. Forgot/Reset Password are marked unavailable until email recovery is implemented.
- **Two Isolated Dashboard Experiences**:
  - **Real Authenticated User**: HTTP-only cookie session, persistent login on refresh, real name/email, real Profile Update and Change Password in Settings, and a clean empty workspace (never displays fake monitoring statistics).
  - **Demo User (`ShopAPI`)**: Explore all monitoring views with simulated data (`Overview`, `Live Requests`, `Endpoints`, `Errors`, `Performance`, `Database`, `Server Health`, `Deployments`, `Alerts`, `Projects`, `API Keys`) without accessing protected backend data.

---

## Technology Stack

**Frontend (`client/`):** React 18, Vite, JavaScript (JSX), Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React, plain CSS animations.

**Backend (`server/`):** Node.js, Express.js (ES modules), MongoDB Atlas, Mongoose 9.13.6, `jsonwebtoken`, `bcryptjs`, `dotenv`, `cors`, `cookie-parser`, `express-rate-limit`, `nodemon` (dev).

---

## Folder Structure

```text
TracePilot/
├── .gitignore
├── README.md
├── LEARNING.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/AuthContext.jsx
│       ├── data/mockData.js
│       ├── pages/
│       └── services/api.js
└── server/
    ├── .env.example
    ├── .gitignore
    ├── package.json
    ├── server.js
    ├── config/db.js
    ├── controllers/authController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   └── errorMiddleware.js
    ├── models/User.js
    └── routes/authRoutes.js
```

---

## Environment Setup

**Backend (`server/.env`)** — copy from `server/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/tracepilot?retryWrites=true&w=majority
JWT_SECRET=<64-hex-char-random-secret>
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```
Generate a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Frontend (`client/.env`)** — optional locally (defaults to `http://localhost:5000/api`), copy from `client/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Never commit `.env` files or secrets to Git.

---

## Running Locally

```bash
# Terminal 1 — Backend
cd server
npm install
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend health check: `http://localhost:5000/api/health`

---

## Verified Phase 2 Auth Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check (`HTTP 200`) |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register user, bcrypt hash, set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate user, set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear HTTP-only JWT cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user |
| `PUT` | `/api/auth/profile` | Protected | Update authenticated user's name |
| `PUT` | `/api/auth/change-password` | Protected | Verify current password, update hash, invalidate old JWT sessions |
