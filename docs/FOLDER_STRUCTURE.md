# TracePilot — Folder Structure & Learning Guide

A simple, beginner-friendly map of every folder and file in **TracePilot** so you can read, understand, and confidently explain the entire codebase during interviews.

---

## 1. Complete Actual Folder Tree

```text
TracePilot/
├── .github/
│   └── workflows/
│       └── ci.yml                      # GitHub Actions CI (unit tests, build, syntax check)
├── .gitignore
├── README.md                           # Project overview, setup, and test results
├── LEARNING.md                         # Step-by-step beginner guide & concepts
├── PROJECT_AUDIT_REPORT.md             # Independent audit & verification report
├── render.yaml                         # Render backend deployment blueprint
│
├── frontend/                             # React 18 + Vite + Tailwind + Recharts dashboard
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json                     # SPA rewrite for Vercel client-side routes
│   ├── vite.config.js                  # Vendor chunk splitting (manualChunks)
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│   │   ├── main.jsx                    # React root entry point (ErrorBoundary, ThemeProvider, ToastProvider, BrowserRouter, AuthProvider)
│   │   ├── App.jsx                     # Route table + React.lazy() code splitting
│   │   ├── index.css                   # Tailwind layers, Light/Dark CSS variables, animations
│   │   ├── layouts/
│   │   │   └── DashboardLayout.jsx     # Sidebar, topbar, project switcher, theme toggle, Ctrl+K, <Outlet />
│   │   ├── components/
│   │   │   ├── common/                 # Shared UI primitives used across pages
│   │   │   │   ├── DataTable.jsx       # Theme-aware keyboard-accessible table wrapper
│   │   │   │   ├── EmptyWorkspace.jsx  # Honest empty state for real users without data
│   │   │   │   ├── ErrorBoundary.jsx   # Top-level React error recovery screen
│   │   │   │   ├── ErrorState.jsx      # Reusable API error banner with Retry action
│   │   │   │   ├── Logo.jsx            # Theme-aware SVG TracePilot brand mark
│   │   │   │   ├── ProtectedRoute.jsx  # Guards /dashboard/* (real auth OR Demo Mode)
│   │   │   │   ├── RetentionBanner.jsx # 7-day TTL notice when 30d range is selected
│   │   │   │   ├── Skeleton.jsx        # Geometry-matched KPI, Chart, and Table skeletons
│   │   │   │   ├── StatusBadge.jsx     # Shared MethodBadge, StatusBadge, and SemanticBadge
│   │   │   │   ├── ThemeToggle.jsx     # Light/Dark quick button & Settings 3-way selector
│   │   │   │   └── Tooltip.jsx         # Lightweight hover/focus accessible tooltip
│   │   │   ├── charts/
│   │   │   │   ├── Charts.jsx          # Theme-aware Recharts wrappers + ChartTooltip
│   │   │   │   └── LandingPreviewCharts.jsx # Lazy-loaded Recharts wrapper for Landing /
│   │   │   ├── dashboard/
│   │   │   │   └── MetricCard.jsx      # Reusable KPI stat card (tabular numbers, nowrap)
│   │   │   ├── modals/
│   │   │   │   ├── AccessibleModal.jsx # Focus-trapped, scroll-locked, Escape-dismissable dialog
│   │   │   │   ├── CommandPalette.jsx  # Ctrl+K / Cmd+K navigation, project, range & theme switcher
│   │   │   │   └── ConfirmModal.jsx    # Reusable destructive-action confirmation modal
│   │   │   └── navigation/
│   │   │       ├── Navbar.jsx          # Public landing/docs navbar + theme toggle
│   │   │       └── Footer.jsx          # Public footer
│   │   ├── pages/
│   │   │   ├── public/
│   │   │   │   ├── Home.jsx            # Landing page with lazy preview charts & SVG sparklines
│   │   │   │   └── Documentation.jsx   # SDK & metrics guide with TOC & metrics filter
│   │   │   ├── auth/
│   │   │   │   ├── Login.jsx           # Split login form + theme toggle + validation
│   │   │   │   ├── Register.jsx        # Registration + live password strength meter
│   │   │   │   ├── ForgotPassword.jsx  # Honest notice (SMTP not configured)
│   │   │   │   └── ResetPassword.jsx   # Honest notice (SMTP not configured)
│   │   │   └── dashboard/
│   │   │       ├── Overview.jsx        # Unified 6 KPIs, P99 latency, charts & live stream
│   │   │       ├── LiveRequests.jsx    # Socket.IO stream, CSV export, focus-trapped drawer
│   │   │       ├── Endpoints.jsx       # Route stats, PATCH pill, directional sort & CSV export
│   │   │       ├── Performance.jsx     # P95/P99 tail latency, reactive demo RPM & slow requests
│   │   │       ├── Errors.jsx          # SHA-256 grouped errors, accurate counts & CSV export
│   │   │       ├── Database.jsx        # Mongoose metadata stats, filter & CSV export
│   │   │       ├── ServerHealth.jsx    # Process-level CPU/RSS/V8 heap/event-loop charts
│   │   │       ├── Deployments.jsx     # Equal-window before/after comparisons + bar chart
│   │   │       ├── Alerts.jsx          # Threshold alert rules + history
│   │   │       ├── Projects.jsx        # Project CRUD & switching
│   │   │       ├── ApiKeys.jsx         # Hashed API keys + one-time reveal + setup guide
│   │   │       └── Settings.jsx        # Appearance selector, profile, password & preview toggles
│   │   ├── context/
│   │   │   ├── AuthContext.jsx         # Auth state + real projects vs isolated Demo Mode
│   │   │   ├── ThemeContext.jsx        # Light / Dark / System state + chart color tokens
│   │   │   └── ToastContext.jsx        # Global auto-dismiss aria-live notifications
│   │   ├── hooks/
│   │   │   └── useDebounce.js          # 280ms debouncer for API-backed search inputs
│   │   ├── services/
│   │   │   ├── api.js                  # Axios client (withCredentials: true) + endpoint helpers
│   │   │   └── socket.js               # Authenticated Socket.IO client wrapper
│   │   ├── utils/
│   │   │   ├── exportCsv.js            # Formula-injection-safe client-side CSV exporter
│   │   │   └── formatters.js           # Shared formatDate, formatDateTime, formatShortTime, formatUptime
│   │   └── data/
│   │       └── mockData.js             # ShopAPI sample data strictly for Demo Mode (/demo)
│
├── backend/                             # Node.js + Express + Mongoose + Socket.IO backend (ESM)
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js                       # App bootstrap, headers, CORS, CSRF, routes, graceful shutdown
│   ├── config/
│   │   └── db.js                       # MongoDB Atlas connection helper (dbName: tracepilot)
│   ├── models/                         # 11 Mongoose schemas + indexes + TTL retention
│   │   ├── User.js
│   │   ├── Project.js
│   │   ├── ApiKey.js
│   │   ├── RequestEvent.js             # 7-day TTL
│   │   ├── ErrorLog.js                 # 30-day TTL
│   │   ├── IngestedErrorEvent.js       # 7-day TTL (atomic dedup receipts)
│   │   ├── ServerMetric.js             # 7-day TTL
│   │   ├── DbMetric.js                 # 7-day TTL
│   │   ├── AlertRule.js
│   │   ├── AlertHistory.js             # 30-day TTL
│   │   └── Deployment.js
│   ├── controllers/                    # Business logic, validation & MongoDB operations
│   │   ├── authController.js
│   │   ├── projectController.js
│   │   ├── apiKeyController.js
│   │   ├── ingestController.js
│   │   ├── monitoringController.js
│   │   ├── alertController.js
│   │   └── deploymentController.js
│   ├── routes/                         # Express route definitions + rate limiters
│   │   ├── authRoutes.js
│   │   ├── projectRoutes.js
│   │   ├── ingestRoutes.js
│   │   └── monitoringRoutes.js
│   ├── middleware/                     # Cross-cutting request/error guards
│   │   ├── authMiddleware.js           # protect (JWT cookie + tokenVersion) & verifyOrigin (CSRF)
│   │   └── errorMiddleware.js          # 404 notFound & centralized errorHandler
│   ├── services/                       # Long-running/reusable services
│   │   ├── socket.js                   # Socket.IO auth, rooms, expiry timer, disconnectUserSockets
│   │   └── alertEvaluator.js           # 60s alert rule evaluator (.unref() + re-entrancy lock)
│   ├── utils/                          # Pure shared helpers
│   │   ├── apiKey.js                   # randomBytes(32), SHA-256 hash, timingSafeEqual verify
│   │   └── analytics.js                # parseTimeRange & nearest-rank calculatePercentile
│   └── tests/
│       ├── analytics.test.js           # Offline unit tests (10 tests, runs in CI)
│       └── integration.test.js         # Live Atlas HTTP/Socket.IO tests (7 tests)
│
├── sdk/                                # Standalone local @tracepilot/express SDK (0 dependencies)
│   ├── index.js                        # Middleware, captureError, monitorMongoose, batching, health
│   ├── package.json
│   ├── README.md
│   └── tests/
│       └── sdk.test.js                 # SDK unit & reliability tests (9 tests)
│
├── examples/
│   └── shop-api/                       # Independent Express + Mongoose demo app
│       ├── .env.example
│       ├── .gitignore
│       ├── package.json                # Depends on @tracepilot/express via file:../../sdk
│       ├── package-lock.json
│       ├── README.md
│       ├── server.js                   # Wires monitorMongoose BEFORE models + control panel
│       ├── models/
│       │   ├── Product.js
│       │   └── Order.js
│       ├── routes/
│       │   └── apiRoutes.js            # CRUD + /api/demo/* (disabled in production)
│       ├── public/                     # Vanilla HTML/CSS/JS control panel (no secrets)
│       │   ├── index.html
│       │   ├── style.css
│       │   └── app.js
│       └── scripts/
│           └── generateTraffic.js      # Bounded traffic generator (max 200 reqs)
│
└── docs/                               # Detailed technical & interview docs
    ├── API.md                          # REST endpoints & Socket.IO events
    ├── ARCHITECTURE.md                 # System & sequence Mermaid diagrams
    ├── CODE_WALKTHROUGH.md             # File-by-file reading guide
    ├── DATABASE.md                     # Collections, indexes & TTL retention
    ├── DEMO_GUIDE.md                   # 5-minute interview walkthrough + Demo fallback
    ├── DEPLOYMENT.md                   # Vercel + Render + Atlas checklist
    ├── FOLDER_STRUCTURE.md             # This file
    ├── INTERVIEW.md                    # Pitches + 52 interview Q&As
    └── RESUME.md                       # Honest ATS resume & LinkedIn copy
```

---

## 2. Purpose of Every Important Folder

| Folder | Why It Exists |
| --- | --- |
| `frontend/src/layouts/` | Holds `DashboardLayout.jsx` — the persistent sidebar and topbar rendered once around all `/dashboard/*` child pages via `<Outlet />`. |
| `frontend/src/components/common/` | Reusable building blocks shared across multiple pages (`DataTable`, `Logo`, `EmptyWorkspace`, `ProtectedRoute`, `RetentionBanner`). |
| `frontend/src/components/charts/` | Centralizes Recharts visualizations so colors, axes, and tooltips stay identical across the app. |
| `frontend/src/components/dashboard/` | Dashboard-specific display widgets (`MetricCard`). |
| `frontend/src/components/modals/` | Accessible portaled dialogs (`AccessibleModal` + `ConfirmModal`) with focus trapping, Escape dismissal, and focus restoration. |
| `frontend/src/components/navigation/` | Public-site chrome (`Navbar` and `Footer`). |
| `frontend/src/pages/public/` | Unauthenticated marketing and documentation pages (`Home`, `Documentation`). |
| `frontend/src/pages/auth/` | Sign-in, registration, and password recovery notice pages. |
| `frontend/src/pages/dashboard/` | All 12 authenticated monitoring & workspace views. |
| `frontend/src/context/` | Holds `AuthContext` (session state, project switching, isolated Demo Mode). |
| `frontend/src/hooks/` | Reusable React hooks (`useDebounce`). |
| `frontend/src/services/` | Single place for all network clients (`api.js` for Axios, `socket.js` for Socket.IO). |
| `frontend/src/utils/` | Pure JavaScript formatting helpers shared by pages (`formatters.js`). |
| `frontend/src/data/` | Client-side mock data used **only** when the user enters Demo Mode (`/demo`). |
| `backend/config/` | Database connection setup (`db.js`). |
| `backend/models/` | All 11 Mongoose schemas, validation rules, indexes, and TTL policies. |
| `backend/controllers/` | Request handling, input validation, ownership checks, and MongoDB queries/aggregations. |
| `backend/routes/` | Express URL-to-controller mappings and route-level rate limiters. |
| `backend/middleware/` | Auth (`protect`), CSRF (`verifyOrigin`), and global error handling. |
| `backend/services/` | Long-running / stateful services (`socket.js`, `alertEvaluator.js`). |
| `backend/utils/` | Pure reusable backend helpers (`apiKey.js`, `analytics.js`). |
| `backend/tests/` | Separated offline unit tests (`analytics.test.js`) and live Atlas integration tests (`integration.test.js`). |
| `sdk/` | Standalone zero-dependency local Express SDK (`@tracepilot/express`). |
| `examples/shop-api/` | Independent sample Express app proving TracePilot monitors external servers end-to-end. |
| `docs/` | Detailed architecture, API, database, deployment, demo, and interview guides. |

---

## 3. Architecture Overview (Simple Terms)

### Frontend Architecture
- **Entry:** `main.jsx` mounts `<BrowserRouter>` and `<AuthProvider>` around `<App />`.
- **Routing:** `App.jsx` keeps `/` eager for fast paint and lazy-loads all other routes with `React.lazy()` + `<Suspense>`.
- **Mode Isolation:** `AuthContext.jsx` strictly separates real authenticated users (cookie + Atlas API) from Demo Mode (`/demo`, `sessionStorage` + `mockData.js`).

### Backend Architecture (MVC-Inspired)
- `routes/` receives an HTTP request → applies rate limiting / `protect` middleware → calls the right `controllers/` handler → queries `models/` (MongoDB Atlas) → optionally pushes live updates through `services/socket.js`.
- Shared pure math (`calculatePercentile`, `parseTimeRange`) lives in `utils/analytics.js` so `services/alertEvaluator.js` and `controllers/deploymentController.js` never import helpers from another controller.

### Database Architecture
- **TracePilot DB (`tracepilot`):** Stores accounts, projects, SHA-256 key hashes, and TTL-pruned telemetry (`7d` for high-volume requests/health/DB/dedup receipts, `30d` for grouped errors/alert history).
- **ShopAPI DB (`tracepilot_shop_example`):** Completely separate database so demo e-commerce data never mixes with APM telemetry.

### SDK & Example App Architecture
- `sdk/index.js` is intentionally a single readable CommonJS file with **0 dependencies**.
- `examples/shop-api/` installs it locally (`"file:../../sdk"`), registers `monitor.monitorMongoose(mongoose)` **before** loading models, mounts `app.use(monitor)` before routes, and attaches `app.use(monitor.captureError)` before the final error handler.

---

## 4. Communication & Data Flows

### Frontend ↔ Backend
- **REST (Axios `frontend/src/services/api.js`):** Sends `withCredentials: true` so the browser attaches the HTTP-only `tracepilot_token` cookie automatically. Never stores JWTs in `localStorage`.
- **Real-Time (Socket.IO `frontend/src/services/socket.js`):** Connects to the backend root origin with the same cookie. The server verifies JWT + `tokenVersion` + project ownership before joining `project:<id>`.

### Telemetry Flow: ShopAPI → TracePilot Dashboard
1. Client sends `GET http://localhost:5001/api/products` to **ShopAPI**.
2. `sdk/index.js` starts a monotonic timer (`process.hrtime.bigint()`) and wraps execution in `AsyncLocalStorage({ requestId })`.
3. `Product.find()` triggers `monitorMongoose` hooks, recording only `{ modelName, operation, durationMs, success, requestId }`.
4. `res.on('finish')` normalizes the route and pushes the event into the SDK's bounded in-memory queue.
5. Every `flushIntervalMs` (or when `batchSize` fills), the SDK POSTs `{ events }` to `http://localhost:5000/api/ingest/events` with header `x-tracepilot-key`.
6. `backend/controllers/ingestController.js` verifies the key's SHA-256 hash (`timingSafeEqual`), derives `projectId` strictly from MongoDB, deduplicates events (`eventId` / `IngestedErrorEvent`), saves telemetry to Atlas, and emits `request:new` / `error:new` / `health:update` to room `project:<id>`.
7. `Overview.jsx`, `LiveRequests.jsx`, `Errors.jsx`, and `ServerHealth.jsx` update live via Socket.IO.

---

## 5. Recommended Reading Order for Beginners

1. `README.md` — Big picture and how to run locally.
2. `sdk/index.js` — How Express requests, errors, health, and Mongoose queries are captured.
3. `examples/shop-api/server.js` — How a monitored app integrates the SDK.
4. `backend/server.js` & `backend/config/db.js` — How the backend starts and secures traffic.
5. `backend/models/User.js`, `Project.js`, `ApiKey.js` — Core auth & ownership schemas.
6. `backend/middleware/authMiddleware.js` & `backend/controllers/authController.js` — JWT cookies, `tokenVersion`, CSRF.
7. `backend/utils/apiKey.js` & `backend/controllers/ingestController.js` — Secure ingestion & atomic error deduplication.
8. `backend/utils/analytics.js` & `backend/controllers/monitoringController.js` — MongoDB aggregations & P95/P99 math.
9. `backend/services/socket.js` & `backend/services/alertEvaluator.js` — Real-time rooms & scheduled alerts.
10. `frontend/src/App.jsx` & `frontend/src/context/AuthContext.jsx` — Routing, code splitting & auth state.
11. `frontend/src/services/api.js` & `frontend/src/services/socket.js` — Network layer.
12. `frontend/src/layouts/DashboardLayout.jsx` — Shared dashboard shell.
13. `frontend/src/pages/dashboard/LiveRequests.jsx` & `Overview.jsx` — Real-time UI + charts + drawer.

---

## 6. Important File Paths by Feature

| Feature | Frontend | Backend | SDK / Example |
| --- | --- | --- | --- |
| Authentication | `pages/auth/*`, `context/AuthContext.jsx`, `services/api.js` | `routes/authRoutes.js`, `controllers/authController.js`, `middleware/authMiddleware.js`, `models/User.js` | — |
| Projects & API Keys | `pages/dashboard/Projects.jsx`, `pages/dashboard/ApiKeys.jsx` | `routes/projectRoutes.js`, `controllers/projectController.js`, `controllers/apiKeyController.js`, `utils/apiKey.js` | `examples/shop-api/.env.example` |
| Live Streaming | `pages/dashboard/LiveRequests.jsx`, `services/socket.js` | `services/socket.js`, `controllers/ingestController.js` | `sdk/index.js` |
| Analytics / P95 / P99 | `pages/dashboard/Overview.jsx`, `Endpoints.jsx`, `Performance.jsx`, `components/charts/Charts.jsx` | `utils/analytics.js`, `controllers/monitoringController.js`, `models/RequestEvent.js` | `sdk/index.js` |
| Error Grouping | `pages/dashboard/Errors.jsx` | `controllers/ingestController.js`, `models/ErrorLog.js`, `models/IngestedErrorEvent.js` | `sdk/index.js` (`captureError`) |
| DB Monitoring | `pages/dashboard/Database.jsx` | `controllers/monitoringController.js`, `models/DbMetric.js` | `sdk/index.js` (`monitorMongoose`), `examples/shop-api/models/*` |
| Server Health | `pages/dashboard/ServerHealth.jsx` | `controllers/monitoringController.js`, `models/ServerMetric.js` | `sdk/index.js` (`collectHealthSample`) |
| Alerts | `pages/dashboard/Alerts.jsx`, `layouts/DashboardLayout.jsx` | `controllers/alertController.js`, `services/alertEvaluator.js`, `models/AlertRule.js`, `models/AlertHistory.js` | — |
| Deployments | `pages/dashboard/Deployments.jsx` | `controllers/deploymentController.js`, `models/Deployment.js` | — |
| Accessible Modals & Retention | `components/modals/*`, `components/common/RetentionBanner.jsx`, `hooks/useDebounce.js` | `utils/analytics.js` (`RETENTION_DAYS`) | — |

---

## 7. Common Architecture Interview Questions

1. **Why group frontend pages into `public/`, `auth/`, and `dashboard/`?** It separates unauthenticated routes, login/signup flows, and protected app views so newcomers locate files in seconds without scanning 18 flat files.
2. **Why move `Sidebar.jsx` to `layouts/DashboardLayout.jsx`?** In React Router, it renders `<Outlet />` as the persistent layout shell for every dashboard route — calling it a layout accurately reflects its role.
3. **Why put `calculatePercentile` and `parseTimeRange` in `backend/utils/analytics.js`?** Previously a service (`alertEvaluator.js`) and another controller (`deploymentController.js`) imported helpers from `monitoringController.js`. Extracting pure functions into `utils/` keeps dependencies pointing cleanly downward (`controllers/services → utils`).
4. **Why keep `sdk/index.js` as a single file?** At ~390 lines with zero dependencies, keeping it in one readable CommonJS module makes it easy to audit, package (`5.5 kB` packed), and explain without jumping across micro-files.
5. **Why separate `backend/tests/analytics.test.js` and `backend/tests/integration.test.js`?** Pure unit tests run offline in <1s inside GitHub Actions CI without credentials, while database integration tests explicitly verify live Atlas behavior when run locally.
