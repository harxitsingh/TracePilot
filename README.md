# TracePilot

**TracePilot** is an independent MERN-based **Application Performance Monitoring (APM)** platform for **Node.js and Express.js** applications.

## Project Status

| Phase | Feature Set | Status |
| --- | --- | --- |
| Phase 1 | Landing page, dark dashboard UI, charts, isolated **ShopAPI** Demo Mode | **Complete** |
| Phase 2 | Express API, MongoDB Atlas (`db: tracepilot`), `bcryptjs`, HTTP-only JWT cookie auth | **Complete & Verified** |
| Phase 3 | Project CRUD, ownership checks, project switcher, SHA-256 hashed API keys (`tp_live_...`) | **Complete & Verified** |
| Phase 4 | Local `@tracepilot/express` SDK (`sdk/`) + secure `POST /api/ingest/events` (7-day TTL) | **Complete & Verified** |
| Phase 5 | Real-time Socket.IO streaming, MongoDB aggregations, Overview/Live Requests/Endpoints/Performance | **Complete & Verified** |
| Phase 6 | Error tracking (`captureError` + auto 5xx grouping), SHA-256 fingerprinting, request inspection | **Complete & Verified** |
| Phase 7 | Process-level Server Health (`hrtime`, `cpuUsage`, heap, event loop) & Mongoose metadata monitoring | **Complete & Verified** |
| Phase 8 | Scheduled in-app alert rules (cooldown + min samples) & before/after deployment comparison | **Complete & Verified** |

- **`monitorMongoose()` SDK plugin**: Verified against Atlas with `9` successful + `2` failed operations (`CastError` & duplicate key `11000`), `AsyncLocalStorage` `requestId` linking, and zero leaked documents/query values.
- **Browser E2E**: All 15 steps verified on real Atlas telemetry + `ShopAPI` Demo Mode isolation.
- **Security**: `0` npm audit vulnerabilities in `server/` and `client/`; `sdk/` has `0` dependencies.

*The `@tracepilot/express` SDK is a local development package in `sdk/` — it is **NOT** published to npm.*

---

## Architecture & Folder Structure

```text
TracePilot/
├── .gitignore
├── README.md
├── LEARNING.md
├── sdk/                        # Local zero-dependency Express SDK (@tracepilot/express)
│   ├── package.json
│   ├── index.js
│   └── README.md
├── client/                     # React 18 + Vite + Tailwind + Axios + Recharts + Socket.IO Client
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── components/         # Navbar, Sidebar, MetricCard, DataTable, Charts, EmptyWorkspace
│       ├── context/AuthContext.jsx
│       ├── data/mockData.js    # ShopAPI Demo Mode only
│       ├── pages/              # Landing, Auth, Overview, LiveRequests, Endpoints, Performance,
│       │                       # Errors, ServerHealth, Database, Deployments, Alerts, Projects,
│       │                       # ApiKeys, Settings, Documentation
│       └── services/           # api.js (Axios), socket.js (Socket.IO Client)
└── server/                     # Node.js + Express (ES modules) + Mongoose 9 + Socket.IO
    ├── .env.example
    ├── package.json
    ├── server.js
    ├── config/db.js
    ├── controllers/            # auth, project, apiKey, ingest, monitoring, alert, deployment
    ├── middleware/             # authMiddleware, errorMiddleware
    ├── models/                 # User, Project, ApiKey, RequestEvent, ErrorLog, ServerMetric,
    │                           # DbMetric, AlertRule, AlertHistory, Deployment
    ├── routes/                 # authRoutes, projectRoutes, ingestRoutes, monitoringRoutes
    ├── services/               # socket.js, alertEvaluator.js
    └── utils/apiKey.js         # Native crypto key generator, SHA-256 hash & verifyApiKey()
```

---

## MongoDB Collections & Indexes (`db: tracepilot`)

- `users`: unique normalized `email`, bcrypt `password` (`select: false`), `passwordChangedAt`.
- `projects`: `{ ownerId: 1, createdAt: -1 }`.
- `apikeys`: unique `keyHash` (`select: false`), `{ projectId: 1, createdAt: -1 }`.
- `requestevents`: unique `eventId`, `{ projectId: 1, timestamp: -1 }`, `{ projectId: 1, method: 1, endpoint: 1, timestamp: -1 }`, **7-day TTL** on `timestamp`.
- `errorlogs`: unique `{ projectId: 1, fingerprint: 1 }`, `{ projectId: 1, status: 1, lastSeen: -1 }`, **30-day TTL** on `lastSeen`.
- `servermetrics`: unique `eventId`, `{ projectId: 1, timestamp: -1 }`, **7-day TTL** on `timestamp`.
- `dbmetrics`: unique `eventId`, `{ projectId: 1, timestamp: -1 }`, `{ projectId: 1, modelName: 1, timestamp: -1 }`, **7-day TTL** on `timestamp`.
- `alertrules`: `{ projectId: 1, createdAt: -1 }`.
- `alerthistories`: `{ projectId: 1, triggeredAt: -1 }`, **30-day TTL** on `triggeredAt`.
- `deployments`: `{ projectId: 1, deployedAt: -1 }`.

---

## Running Locally

```bash
# Terminal 1 — Backend (configure server/.env from server/.env.example first)
cd server
npm install
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend Health API: `http://localhost:5000/api/health`
- SDK local installation example: `npm install ../TracePilot/sdk` (see [sdk/README.md](./sdk/README.md)).

## Privacy & Security Highlights

- JWT stored exclusively in HTTP-only cookies (`SameSite`, `Secure` in production) with CSRF origin verification.
- API keys use `crypto.randomBytes(32)` (`tp_live_...`), stored only as SHA-256 hashes, shown once upon creation.
- Ingestion derives `projectId` strictly from the verified API key (never trusts client payloads).
- Never stores passwords, `Authorization` headers, cookies, request/response bodies, query strings, or database documents.
- Socket.IO verifies HTTP-only cookie authentication and project ownership before joining rooms.
- `ShopAPI` Demo Mode stays completely isolated from real user accounts and backend data.
