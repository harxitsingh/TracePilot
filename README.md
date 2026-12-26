# TracePilot

**TracePilot** is an independent MERN-based **Application Performance Monitoring (APM)** platform for **Node.js and Express.js** applications.

---

## 1. Problem Statement & Solution

**Problem:** Backend APIs often degrade silently — slow database queries, rising P95 tail latency, memory creep, or recurring 5xx errors go unnoticed until users report issues.

**Solution:** TracePilot combines:
1. A lightweight, zero-dependency local Express SDK (`@tracepilot/express`) that captures timing, normalized routes, errors, process health, and Mongoose metadata **without storing sensitive payloads or crashing the host app**.
2. A secure Express + MongoDB Atlas backend with HTTP-only JWT cookies, SHA-256 hashed API keys, server-derived tenant isolation, 7-day TTL retention, Socket.IO project rooms, and a 60-second alert scheduler.
3. A responsive React + Vite + Tailwind + Recharts dashboard with real-time streaming, lazy-loaded routes, and an isolated **ShopAPI Demo Mode**.

---

## 2. Project Status (Phases 1–13 Complete)

| Phase | Scope | Status |
| --- | --- | --- |
| **1–8** | Landing page, dashboard UI, MongoDB Atlas auth, projects, hashed API keys, `@tracepilot/express` SDK, ingestion, Socket.IO analytics, error fingerprinting, process health, Mongoose metadata, alerts, deployment comparisons | **Complete & Verified** (checkpoint `bf8ff72`) |
| **9** | Standalone `examples/shop-api/` Express + Mongoose app (separate DB `tracepilot_shop_example`, control panel, bounded traffic generator) | **Complete & Verified** |
| **10** | Route-level `React.lazy` code splitting, Vite `manualChunks`, `:focus-visible` & `prefers-reduced-motion`, responsive/link audit | **Complete & Verified** |
| **11** | Automated `node --test` suites (`backend` + `sdk`), bounded local SDK overhead benchmark, `npm audit`, secret scan, browser regression | **Complete & Verified** |
| **12** | Complete documentation suite (`docs/`), updated `README.md` & `LEARNING.md` | **Complete** |
| **13** | Production deployment prep (`trust proxy`, env validation, graceful shutdown, `COOKIE_SAME_SITE`, `frontend/vercel.json`, `render.yaml`, `sdk` pack dry-run) | **Complete (Not Deployed)** |

> *The `@tracepilot/express` SDK lives locally at `sdk/` and is **NOT** published to npm. No live hosting deployment has been performed.*

---

## 3. Core Features

- **Real-time Monitoring**: Live incoming request stream over authenticated Socket.IO project rooms with accessible Request Details drawer and client-side CSV export.
- **Analytics & Percentiles**: MongoDB aggregation pipelines for total requests, RPM, error/success rate, and exact nearest-rank **P95 / P99** latency.
- **Error Tracking**: Auto-grouped HTTP `5xx` + `monitor.captureError` with deterministic SHA-256 fingerprinting, resolve/reopen workflow, and CSV export (stack traces opt-in).
- **Process Health & DB Monitoring**: Native Node.js CPU/RSS/V8 heap/event-loop metrics + metadata-only `monitor.monitorMongoose(mongoose)` plugin linked via `AsyncLocalStorage`.
- **Alerts & Deployments**: Scheduled alert rules (`windowMinutes`, `minSamples`, `cooldownMinutes`) + equal-window before/after deployment comparisons (with Recharts visualization and explicit non-causation notes).
- **Dual-Theme SaaS UI & Navigation**: Tokenized Light, Dark, and System themes (`ThemeContext` + pre-paint initialization), `Ctrl+K` Command Palette for route/project/range/theme switching, `ErrorBoundary`, global toasts, and skeleton loaders.
- **Isolated Demo Mode**: Client-side `ShopAPI` workspace (`/demo`) that never touches MongoDB or protected backend APIs.

---

## 4. Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React, Socket.IO Client
- **Backend**: Node.js, Express (ES modules), MongoDB Atlas, Mongoose 9, `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `express-rate-limit`, Socket.IO
- **SDK**: Plain CommonJS JavaScript (`node:crypto`, `node:async_hooks`, `node:perf_hooks`, native `fetch` — **0 dependencies**)
- **Testing**: Native Node.js test runner (`node --test` + `node:assert/strict`)

---

## 5. System Architecture & Data Flow

```mermaid
flowchart LR
  App["Monitored Express App\n(examples/shop-api :5001)"] --> SDK["@tracepilot/express\n(hrtime + AsyncLocalStorage\n+ bounded batch queue)"]
  SDK -- "POST /api/ingest/events\n(x-tracepilot-key)" --> API["TracePilot Server (:5000)\nExpress + Socket.IO + Alert Scheduler"]
  API <--> Atlas[("MongoDB Atlas\ndb: tracepilot")]
  UI["React Dashboard (:5173)\nAxios + Socket.IO Client"] <-- "HTTP-only JWT Cookie" --> API
```

---

## 6. Project Structure

```text
TracePilot/
├── README.md
├── LEARNING.md
├── render.yaml                  # Render backend blueprint (placeholders only)
├── docs/                        # ARCHITECTURE, API, DATABASE, DEPLOYMENT,
│                                # INTERVIEW, CODE_WALKTHROUGH, RESUME, DEMO_GUIDE
├── sdk/                         # Local zero-dependency @tracepilot/express SDK
│   ├── index.js
│   ├── package.json
│   ├── README.md
│   └── tests/sdk.test.js
├── examples/shop-api/           # Standalone Express + Mongoose example app
│   ├── server.js
│   ├── models/                  # Product, Order (DB: tracepilot_shop_example)
│   ├── routes/apiRoutes.js
│   ├── public/                  # Vanilla JS dark control panel
│   ├── scripts/generateTraffic.js
│   └── README.md
├── backend/                      # Express + Socket.IO + Mongoose backend
│   ├── server.js
│   ├── .env.example
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/                  # 10 Mongoose models (7d/30d TTL retention)
│   ├── routes/
│   ├── services/                # socket.js, alertEvaluator.js
│   ├── utils/apiKey.js
│   └── tests/analytics.test.js
└── frontend/                      # React + Vite + Tailwind dashboard
    ├── vercel.json              # SPA rewrite rule for client-side routing
    ├── vite.config.js           # Vendor manualChunks code splitting
    ├── .env.example
    └── src/
```

---

## 7. Prerequisites & Environment Variables

- **Node.js** `>= 18.0.0` (verified on `v24.12.0`)
- **MongoDB Atlas** account (with current IP added to IP Access List)

Configure `.env` files from the provided examples (never commit `.env`):
- `backend/.env` (from `backend/.env.example`): `PORT=5000`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=http://localhost:5173`, `NODE_ENV=development` (optional `COOKIE_SAME_SITE`).
- `frontend/.env` (from `frontend/.env.example`): `VITE_API_BASE_URL=http://localhost:5000/api`.
- `examples/shop-api/.env` (from `examples/shop-api/.env.example`): `PORT=5001`, `TRACEPILOT_API_KEY`, `TRACEPILOT_ENDPOINT=http://localhost:5000/api/ingest/events`, `MONGODB_URI`, `NODE_ENV=development`.

---

## 8. Running Locally (Windows PowerShell)

```powershell
# Terminal 1 — TracePilot Backend (:5000)
Set-Location "d:\2026\TracePilot\backend"
npm install
npm run dev

# Terminal 2 — TracePilot Frontend (:5173)
Set-Location "d:\2026\TracePilot\frontend"
npm install
npm run dev

# Terminal 3 — Optional Standalone ShopAPI Example (:5001)
Set-Location "d:\2026\TracePilot\examples\shop-api"
npm install
npm start
```

- Dashboard: `http://localhost:5173` (or `/demo` for isolated mock mode)
- Backend Health API: `http://localhost:5000/api/health`
- ShopAPI Control Panel: `http://localhost:5001`

---

## 9. SDK Integration Example (Local Package)

```powershell
# From another Express app alongside TracePilot (e.g. from examples/shop-api/ use ../../sdk)
npm install ../TracePilot/sdk
```

```js
const mongoose = require('mongoose');
const createTracePilot = require('@tracepilot/express');

const monitor = createTracePilot({
  apiKey: process.env.TRACEPILOT_API_KEY,
  endpoint: process.env.TRACEPILOT_ENDPOINT,
  environment: process.env.NODE_ENV || 'development',
  version: '1.0.0',
});

// Register Mongoose plugin BEFORE requiring/compiling models
monitor.monitorMongoose(mongoose);

app.use(monitor);
// ...your routes...
app.use(monitor.captureError);
```

See [sdk/README.md](./sdk/README.md) and [examples/shop-api/README.md](./examples/shop-api/README.md).

---

## 10. Security, Privacy & API Overview

- Full API reference: [docs/API.md](./docs/API.md)
- Database schema & TTL indexes: [docs/DATABASE.md](./docs/DATABASE.md)
- System architecture & sequence diagrams: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- **Privacy**: Never captures passwords, `Authorization` headers, cookies, request/response bodies, query strings, or database documents.
- **Auth & Tenant Isolation**: HTTP-only JWT cookies, bcrypt passwords, `passwordChangedAt` invalidation, CSRF `Origin` checks, rate limiting, SHA-256 hashed API keys (`crypto.randomBytes(32)` + `timingSafeEqual`), and server-derived `projectId`.

---

## 11. Testing & Actual Verified Results

```powershell
Set-Location "d:\2026\TracePilot\backend"; npm test
# Database-dependent integration tests (requires running server + MongoDB Atlas):
Set-Location "d:\2026\TracePilot\backend"; npm run test:integration
Set-Location "d:\2026\TracePilot\sdk"; npm test
Set-Location "d:\2026\TracePilot\frontend"; npm run build
```

- **Server unit tests (`backend/ npm test`)**: `10/10 PASS` (`calculatePercentile` incl. outliers, `parseTimeRange`, API key generation/hashing/rejection, strict 24-hex `isValidObjectId`).
- **Live Atlas integration tests (`backend/ npm run test:integration`)**: `7/7 PASS` (HTTP auth, security headers, CSRF, cross-account `403` isolation, API key revoke/reject, atomic non-consecutive & concurrent error dedup via `IngestedErrorEvent`, newest-120 `getServerHealth`, alert cooldown, Socket.IO room auth & immediate password-change disconnect, deployment comparison).
- **SDK unit & reliability tests (`sdk/ npm test`)**: `9/9 PASS` (normalization, router-prefix preservation, header omission, error redaction, unreachable collector, `maxRetries: 0`, `errorCaptured: true`, `401` no-retry, duplicate Mongoose guard, `maxQueueSize` bounded queue drop).
- **ShopAPI end-to-end integration (Atlas)**: `PASS` (`tracepilot_shop_example` DB isolation, control panel zero-secret exposure, `8` requests streamed live over Socket.IO, `6` Mongoose ops incl. `CastError` failure, `occurrences: 1` with `token=[REDACTED]`, `NODE_ENV=production` returns `403` on `/api/demo/error`, temporary data cleaned up).
- **Authenticated browser regression (`http://localhost:5173`)**: `9/9 PASS` (register, EmptyWorkspace, accessible modal `Escape`/focus trap, project/alert/deployment CRUD + `ConfirmModal` delete, one-time API key secret + revoke, `30d` `RetentionBanner` show/clear, debounced search, logout + protected route redirect; `0` console errors, `0` unexpected failed requests).
- **Frontend production build**: `PASS` (**main JavaScript chunk** `205.75 kB` / `63.81 kB` gzip; `charts` `446.12 kB` Recharts vendor chunk lazy-loaded away from initial `/` paint via `LandingPreviewCharts.jsx`; CSS `39.74 kB`; zero >500 kB Vite warnings).
- **Frontend UI/UX Redesign Verification**: `PASS` (verified in **Light**, **Dark**, and **System** modes across `360px`, `390px`, `768px`, `1024px`, `1280px`, and `1920px` with zero horizontal overflow, `Ctrl+K` Command Palette, accessible dropdown/drawer `Escape` & focus traps, live Atlas CRUD/telemetry API alignment, and temporary test data cleanup). See [FRONTEND_REDESIGN_REPORT.md](./FRONTEND_REDESIGN_REPORT.md).
- **Dependency audits (`npm audit`)**: `0` vulnerabilities in `backend/`, `frontend/`, and `examples/shop-api/`; `0` dependencies in `sdk/`.
- **CI workflow (`.github/workflows/ci.yml`)**: Created locally (runs `npm ci`, server unit tests, SDK unit tests, frontend build, ShopAPI syntax checks on Node `22`). **Not yet executed remotely on GitHub.**
- **SDK package inspection (`npm pack --dry-run`)**: `PASS` (`3` files only: `README.md`, `index.js`, `package.json`; `5.3 kB` packed, `15.6 kB` unpacked).
- **Bounded local SDK overhead** (Node `v24.12.0`, `win32 x64`, 300 sequential localhost requests, stub collector — not a production-scale benchmark): baseline `0.501ms` avg (`0.890ms` P95) vs. with SDK `0.853ms` avg (`1.385ms` P95), `+0.351ms` avg overhead.

---

## 12. Known Limitations & Future Improvements

- Regex-based sanitization cannot guarantee redaction of every possible arbitrary secret.
- Nearest-rank percentiles buffer durations per bucket; high-traffic systems should move to approximate histograms (t-digest/HdrHistogram).
- Single-instance alert scheduler pauses on sleeping free tiers and requires distributed locking if scaled horizontally.
- Cross-origin cookies require `SameSite=None` + `Secure` (prefer same-site custom domains in production).
- Future ideas: npm publishing (after thorough review), OpenTelemetry exporter, distributed alert workers, multi-user team roles.

---

## 13. Documentation Index

- [LEARNING.md](./LEARNING.md) — Beginner-friendly technical guide
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Architecture & Mermaid diagrams
- [docs/API.md](./docs/API.md) — Complete REST & Socket.IO reference
- [docs/DATABASE.md](./docs/DATABASE.md) — Collections, indexes & TTL retention
- [docs/FOLDER_STRUCTURE.md](./docs/FOLDER_STRUCTURE.md) — Clean folder map, file purposes & beginner reading order
- [docs/CODE_WALKTHROUGH.md](./docs/CODE_WALKTHROUGH.md) — File-by-file study guide
- [docs/INTERVIEW.md](./docs/INTERVIEW.md) — Pitches + 52 Q&A
- [docs/RESUME.md](./docs/RESUME.md) — Honest ATS resume & LinkedIn copy
- [docs/DEMO_GUIDE.md](./docs/DEMO_GUIDE.md) — 5-minute demo + Atlas fallback
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Production deployment prep
