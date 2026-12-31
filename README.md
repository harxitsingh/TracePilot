<div align="center">

<img src="./frontend/public/favicon.svg" alt="TracePilot logo" width="76" />

# TracePilot

**Application performance monitoring for Node.js & Express.**

See every request. Understand every slowdown. Debug with confidence.

An independent, full-stack observability platform that turns backend telemetry into actionable performance insights — powered by a lightweight monitoring SDK, secure ingestion pipeline, and a real-time analytics dashboard.

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4-222222?style=flat-square&logo=express)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--time-222222?style=flat-square&logo=socketdotio)](https://socket.io/)
[![CI](https://github.com/harxitsingh/TracePilot/actions/workflows/ci.yml/badge.svg)](https://github.com/harxitsingh/TracePilot/actions/workflows/ci.yml)

[Features](#capabilities) · [Architecture](#system-architecture) · [Quickstart](#quickstart) · [SDK](#integrate-an-express-application) · [Engineering](#engineering-decisions) · [Documentation](#documentation)

</div>

---

## Why TracePilot?

An API can return a successful response while becoming progressively slower. A database query may be responsible for most of its latency. A newly deployed release can increase errors even though the application still appears healthy.

Traditional console logs help investigate individual failures, but they do not automatically provide latency distributions, historical trends, correlated database operations, or project-level monitoring.

TracePilot addresses that gap through three independently usable layers:

| Layer | Responsibility |
| --- | --- |
| **Instrumentation SDK** | Observe Express HTTP requests, errors, Node.js process health, and Mongoose operations without requiring changes to every route. |
| **Telemetry platform** | Authenticate ingestion, normalize events, enforce project isolation, retain monitoring history, calculate metrics, and evaluate alert rules. |
| **Monitoring dashboard** | Investigate requests, identify slow endpoints, explore errors, compare deployments, and manage monitored projects. |

Unlike a conventional CRUD application, TracePilot includes an instrumentation library, an asynchronous telemetry pipeline, aggregation-based analytics, authenticated real-time communication, and reliability trade-offs.

> **Project status:** Phases 1–13 implemented, followed by the frontend redesign. The platform runs locally with MongoDB Atlas. The SDK is distributed as a local package; it is not published to npm. Deployment configuration is provided, but a publicly hosted instance is not claimed.

## Capabilities

| Module | What you can do |
| --- | --- |
| **Overview** | Inspect total requests, average response time, P95 latency, error rate, success rate, throughput, and historical charts. |
| **Live Requests** | Receive telemetry through authenticated Socket.IO connections; pause, filter, search, inspect request details, and export CSV. |
| **Endpoints & Performance** | Group normalized HTTP routes, rank endpoints by latency and errors, and evaluate P95/P99 tail latency. |
| **Error Tracking** | Investigate fingerprinted errors, occurrence counts, sanitized stack traces (opt-in), and resolve/reopen issues. |
| **Database Monitoring** | Explore Mongoose operation duration, model names, failed operations, and request-linked database metrics. |
| **Server Health** | Monitor Node.js CPU usage, RSS, V8 heap, uptime, event-loop delay, and heartbeat availability. |
| **Alerts** | Define error-rate, latency, memory, and missing-heartbeat rules with thresholds, evaluation windows, minimum samples, and cooldowns. |
| **Deployments** | Record version markers and compare equivalent before/after windows for request volume, latency, and error rate. |
| **Projects & API Keys** | Manage independent monitoring projects, issue project-scoped keys, regenerate or revoke credentials, and isolate project data. |
| **Developer Experience** | Light, Dark, and System themes; Ctrl+K / Cmd+K command palette; responsive navigation; skeletons, toasts, retry states, accessible dialogs, and CSV exports. |

### Try it two ways

| Demo workspace | Connected workspace |
| --- | --- |
| Open `/demo` to explore the isolated, simulated ShopAPI dashboard. | Create an account, create a project, generate an API key, and instrument an actual Express backend. |
| No Atlas credentials are required for the demo UI. | Observe actual ingested telemetry and persistent project data. |

The repository also includes a runnable **ShopAPI** example that generates genuine HTTP, error, process, and Mongoose telemetry using a separate business database. It is not required to monitor another application.

## System architecture

```mermaid
flowchart LR
    subgraph Host["Monitored application"]
        APP["Express routes"]
        MDB[("Application database")]
        SDK["TracePilot SDK"]
        APP --> MDB
        APP --> SDK
        MDB -. "Mongoose operation metadata" .-> SDK
    end

    subgraph Platform["TracePilot backend"]
        ING["Ingestion API"]
        AUTH["Auth and project APIs"]
        ANALYTICS["Aggregation and analytics"]
        ALERTS["Alert evaluator"]
        SOCKET["Socket.IO"]
        ING --> STORE[("MongoDB Atlas")]
        ING --> SOCKET
        AUTH --> STORE
        STORE --> ANALYTICS
        STORE --> ALERTS
        ALERTS --> SOCKET
    end

    SDK -- "Batched events / API key" --> ING
    UI["React dashboard"] <-- "REST / JWT cookie" --> AUTH
    UI <-- "Project analytics" --> ANALYTICS
    SOCKET -- "Authorized project room" --> UI
```

### How a request becomes an insight

```mermaid
sequenceDiagram
    participant Client
    participant SDK as Express + SDK
    participant DB as Application database
    participant Collector as TracePilot collector
    participant Atlas as TracePilot Atlas
    participant UI as Dashboard

    Client->>SDK: GET /api/products/123
    Note over SDK: Create request ID and start monotonic timer
    SDK->>DB: Mongoose operation
    DB-->>SDK: Operation completes
    SDK-->>Client: HTTP response
    Note over SDK: Record route, status, latency and linked DB metadata
    SDK->>Collector: POST /api/ingest/events (batched)
    Collector->>Collector: Validate active project API key and events
    Collector->>Atlas: Store telemetry and group errors
    Collector-->>SDK: 202 Accepted
    Collector-->>UI: Socket.IO event for authorized project
    UI->>Collector: Fetch selected time-range metrics
    Collector->>Atlas: Aggregate stored events
    Atlas-->>Collector: Results
    Collector-->>UI: Updated analytics
```

The monitored application's database remains independent of TracePilot's telemetry database. The SDK records metadata rather than business documents or request bodies, and telemetry delivery is decoupled from the application's response.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite 6, Tailwind CSS 3, React Router, Recharts 2, Lucide React, Axios |
| Backend | Node.js, Express 4, ES modules, REST APIs |
| Database | MongoDB Atlas, Mongoose 9, aggregation pipelines, compound/unique/TTL indexes |
| Monitoring SDK | CommonJS, native Fetch, `node:crypto`, `node:async_hooks`, `node:perf_hooks`, monotonic high-resolution timing |
| Real-time transport | Socket.IO 4, project-scoped authenticated rooms |
| Authentication | JWT, HTTP-only cookies, bcryptjs, CORS, origin validation, rate limiting |
| Verification | Node.js native test runner, live Atlas integration tests, Vite production build, GitHub Actions |
| Deployment configuration | Render backend blueprint, Vercel SPA rewrite, environment-based configuration |

The SDK has **zero runtime dependencies**. Node's built-in APIs handle timing, request context, cryptography, process metrics, and network delivery.

## Quickstart

### Prerequisites

- Node.js 22 LTS (recommended to match the repository's CI configuration) and npm.
- MongoDB Atlas connection URI for real monitoring.
- An authorized database user and an appropriate Atlas IP Access List entry.

### 1. Clone and install

```bash
git clone https://github.com/harxitsingh/TracePilot.git
cd TracePilot
npm --prefix backend ci
npm --prefix frontend ci
```

### 2. Configure the environment

From the repository root, on Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

On macOS/Linux, use `cp` instead of `Copy-Item`.

**`backend/.env`**

```dotenv
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/tracepilot
JWT_SECRET=<generated-random-secret>
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Generate a random JWT signing secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

**`frontend/.env`**

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
```

Replace placeholders with private values in your own local files. Never expose database credentials, JWT signing secrets, or ingestion keys in Git, client bundles, or screenshots.

### 3. Start both services

Run these in **separate terminals**, from the repository root:

```bash
# Terminal 1 — backend
npm --prefix backend run dev
```

```bash
# Terminal 2 — frontend
npm --prefix frontend run dev
```

| Service | Local URL |
| --- | --- |
| Web application | http://localhost:5173 |
| Simulated demo | http://localhost:5173/demo |
| Backend health check | http://localhost:5000/api/health |
| Optional example application | http://localhost:5001 |

Confirm the backend is connected to Atlas before signing in. If port 5000 or 5173 is occupied, identify the existing process first; do not run duplicate servers on the same port.

### 4. Create a monitoring project

1. Register and sign in.
2. Navigate to **Projects** and create a project for an Express application.
3. Open **API Keys**, generate a key, and copy it at creation time.
4. Keep the key in the monitored application's server-side environment.
5. Integrate the SDK, make some requests, and observe the dashboard.

## Integrate an Express application

Install the local SDK from your **application's backend**, not its React frontend. Adjust the relative path to the location of your TracePilot checkout.

```bash
npm install ../TracePilot/sdk
```

Set server-side environment variables in the monitored project:

```dotenv
TRACEPILOT_API_KEY=<project-ingestion-key>
TRACEPILOT_ENDPOINT=http://localhost:5000/api/ingest/events
```

### Middleware and database instrumentation

The following CommonJS example assumes that your host application loads its environment variables before initialization.

```javascript
const express = require('express');
const mongoose = require('mongoose');
const createTracePilot = require('@tracepilot/express');

const app = express();

const monitor = createTracePilot({
  apiKey: process.env.TRACEPILOT_API_KEY,
  endpoint: process.env.TRACEPILOT_ENDPOINT,
  environment: process.env.NODE_ENV || 'development',
  version: '1.0.0',
  captureStack: false,
});

// Register before compiling Mongoose models.
monitor.monitorMongoose(mongoose);

// Instrument requests before registering application routes.
app.use(monitor);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Register after routes, before the final Express error handler.
app.use(monitor.captureError);
app.use((err, req, res, next) => {
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(5001);
```

For an existing application, preserve its normal database connection, routing, authentication, and error middleware; the SDK is an instrumentation layer, not an application replacement.

### SDK behavior

| Mechanism | Implementation |
| --- | --- |
| Request duration | `process.hrtime.bigint()` measures elapsed time independently of wall-clock changes. |
| Context propagation | `AsyncLocalStorage` associates Mongoose operation metadata with the active HTTP request ID. |
| Route normalization | Express route patterns reduce cardinality by avoiding individual resource IDs as separate endpoint groups. |
| Delivery | A bounded in-memory queue batches telemetry and uses request timeouts and limited retries. |
| Defaults | Batch size 25, flush interval 3 seconds, queue limit 500, collector timeout 4 seconds, up to 2 retries, heartbeat interval 30 seconds. |
| Shutdown | `monitor.flush()` and `monitor.shutdown()` support draining pending telemetry during graceful shutdown. |
| Privacy | Request/response bodies, cookies, authorization headers, database documents and query values are not collected; error redaction is best effort. |

Delivery is best effort, not a durable message queue: temporary collector failures, queue overflow, or abrupt process termination may cause dropped monitoring events.

See the [SDK reference](./sdk/README.md) for more details.

## Run the real ShopAPI example

The example is a standalone Express + Mongoose application, not part of the monitoring dashboard. Use it to observe genuine telemetry without connecting a personal project.

```bash
npm --prefix examples/shop-api ci
```

Copy `examples/shop-api/.env.example` to `examples/shop-api/.env`, set `MONGODB_URI`, and paste the ingestion key from your TracePilot project into `TRACEPILOT_API_KEY`. The example uses database `tracepilot_shop_example`, separate from `tracepilot`.

With both TracePilot services running:

```bash
npm --prefix examples/shop-api start
```

Open http://localhost:5001 for the control panel. In a separate terminal:

```bash
npm --prefix examples/shop-api run traffic -- --mode=mixed --count=20 --delay=250 --concurrency=2
```

The bounded traffic generator also supports `normal`, `slow`, and `errors` modes. The example's simulation endpoints are disabled in production mode.

**Suggested demonstration:** Generate traffic → inspect the live stream → identify a slow endpoint → examine a correlated database operation → inspect a grouped error → create an alert rule → compare deployment windows.

See [ShopAPI setup](./examples/shop-api/README.md) and the [demo walkthrough](./docs/DEMO_GUIDE.md).

## Engineering decisions

### 1. Measure latency distributions, not just the average

A small number of very slow requests can be invisible in an average. TracePilot calculates exact nearest-rank percentiles alongside request counts and rates.

For a sorted set of durations, the percentile is:

```text
rank = ceil((percentile / 100) × number_of_samples)
percentile_value = sorted_durations[rank - 1]
error_rate = (error_requests / total_requests) × 100
requests_per_minute = total_requests / selected_window_minutes
```

P95 represents a latency threshold at or below which at least 95% of sampled requests completed. P99 provides an additional view of tail latency. Exact percentile calculations make interpretation straightforward, but retaining duration arrays during aggregation limits scalability at high traffic.

### 2. Correlate requests and database work

The SDK establishes request context with `AsyncLocalStorage` and registers Mongoose hooks for operation timing and outcomes. Successful and failed operations are associated with the request ID when the context is available.

This enables request-level investigation without storing query filters, business data, or credentials. It is local request correlation, not a complete distributed tracing system.

### 3. Group repeated failures

Deterministic SHA-256 error fingerprints group recurring failures rather than presenting every occurrence as an unrelated issue. Unique indexes and atomic deduplication records protect occurrence counts against repeated event delivery.

### 4. Isolate data by project

Browser sessions and ingestion credentials serve different purposes:

- HTTP-only JWT cookies authenticate dashboard users.
- Project-scoped random API keys authenticate telemetry producers; stored keys are hashed using SHA-256.
- Controllers verify ownership, and ingestion derives the project identity from the validated key.
- Socket.IO room membership is authorized before streaming project events.
- Password changes invalidate older sessions using token versioning.
- Origin checks, CORS, rate limiting, and bounded JSON payloads add defensive controls.

These are implemented security measures, not a claim of a complete independent security certification.

### 5. Retain only useful monitoring history

MongoDB TTL indexes automatically expire high-volume event records. Compound indexes support project/time-range access and unique indexes enforce identity constraints.

| Collections | Retention |
| --- | --- |
| `requestevents`, `servermetrics`, `dbmetrics` | 7 days |
| `ingestederrorevents` (deduplication records) | 7 days |
| `errorlogs` (from last seen), `alerthistories` | 30 days |
| Users, projects, API keys, alert rules, deployments | Persistent until explicit deletion |

The dashboard displays a retention warning when the chosen range exceeds available raw telemetry. See [database schema and indexes](./docs/DATABASE.md).

### 6. Evaluate alerts and compare releases

The backend periodically evaluates enabled rules using a configured threshold, window, minimum sample count, and cooldown. The deployment comparison uses equal time windows on either side of a recorded deployment marker.

A difference after deployment indicates correlation, not proof that the deployment caused the change. The UI explicitly handles insufficient data.

### 7. Maintain a theme-aware, accessible UI

Semantic CSS variables and `ThemeContext` drive Light, Dark, and System themes. Pre-paint initialization reduces theme flashing, while chart colors follow the active theme. The frontend uses route-level loading, a deferred landing preview, keyboard-accessible dialogs, command navigation, error boundaries, and clear loading, error, and empty states.

## API reference

All project analytics routes require an authenticated user with access to that project. Ingestion uses a separate project API key.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Collector health |
| POST | `/api/auth/register`, `/api/auth/login` | Create account / authenticate |
| POST | `/api/auth/logout` | Clear browser session |
| GET | `/api/auth/me` | Current user |
| GET / POST | `/api/projects` | List / create projects |
| GET / PUT / DELETE | `/api/projects/:id` | Manage a project |
| GET / POST | `/api/projects/:id/keys` | List / create ingestion keys |
| PATCH | `/api/projects/:id/keys/:keyId/revoke` | Revoke a credential |
| POST | `/api/projects/:id/keys/:keyId/regenerate` | Rotate a credential |
| POST | `/api/ingest/events` | Accept batched monitoring events |
| GET | `/api/projects/:id/overview` | Summary analytics |
| GET | `/api/projects/:id/requests` | Request history |
| GET | `/api/projects/:id/requests/:requestId` | Request details |
| GET | `/api/projects/:id/endpoints`, `/api/projects/:id/performance` | Route and latency analytics |
| GET / PATCH | `/api/projects/:id/errors`, `/api/projects/:id/errors/:errorId/status` | Error investigation |
| GET | `/api/projects/:id/health`, `/api/projects/:id/database` | Process and database metrics |
| GET / POST | `/api/projects/:id/alerts`, `/api/projects/:id/deployments` | Alert rules and deployment markers |
| GET | `/api/projects/:id/deployments/:deploymentId/compare` | Before/after comparison |

**Real-time events:** `request:new`, `error:new`, `health:update`, `alert:triggered`.

For complete request/response contracts, parameters, mutation routes, and Socket.IO connection details, refer to [API documentation](./docs/API.md).

## Repository structure

```text
TracePilot/
├── frontend/                       # React monitoring dashboard
│   ├── src/
│   │   ├── components/             # Charts, modals, shared UI
│   │   ├── context/                # Authentication, theme, toasts
│   │   ├── layouts/                # Dashboard navigation and shell
│   │   ├── pages/                  # Public, auth, dashboard views
│   │   ├── services/               # HTTP API and Socket.IO clients
│   │   ├── hooks/                  # Shared React behavior
│   │   ├── utils/                  # Formatters and CSV export
│   │   └── index.css               # Semantic theme tokens
│   ├── .env.example
│   └── vercel.json
├── backend/                        # REST API and telemetry collector
│   ├── config/                     # Atlas connection
│   ├── controllers/                # Auth, ingestion, analytics, CRUD
│   ├── middleware/                 # Auth and error handling
│   ├── models/                     # Mongoose schemas and indexes
│   ├── routes/                     # REST route definitions
│   ├── services/                   # Socket.IO and alert evaluation
│   ├── utils/                      # API key and analytics helpers
│   ├── tests/                      # Unit and Atlas integration tests
│   └── server.js
├── sdk/                            # Local @tracepilot/express package
│   ├── index.js                    # Instrumentation and event delivery
│   └── tests/
├── examples/
│   └── shop-api/                   # Independent instrumented example
├── docs/                           # Architecture, API, database, guides
├── .github/workflows/ci.yml         # Continuous integration
├── render.yaml                     # Backend deployment blueprint
├── LEARNING.md
└── README.md
```

For individual file responsibilities and the recommended reading order, see [folder structure](./docs/FOLDER_STRUCTURE.md).

## Testing and verification

Run from the repository root:

```bash
npm --prefix backend test
npm --prefix sdk test
npm --prefix frontend run build
npm --prefix backend audit
npm --prefix frontend audit

# With the backend running and a configured Atlas connection:
npm --prefix backend run test:integration

# Inspect the local SDK distributable without publishing:
npm --prefix sdk pack --dry-run
```

The repository's documented verification runs report the following results. These are recorded results, not guarantees for every future revision; the CI badge reflects the workflow status.

| Check | Recorded result |
| --- | --- |
| Backend unit tests | 10/10 passed |
| SDK unit tests | 9/9 passed |
| Live Atlas integration suite | 7/7 passed |
| Real ShopAPI telemetry | Verified HTTP, error, Socket.IO and Mongoose data |
| Frontend regression | Both Light and Dark checked across six viewport widths (360–1920 px) |
| Frontend build | Passed; main shell 205.75 kB (63.81 kB gzip), Recharts vendor chunk 446.12 kB deferred from initial landing load |
| Dependency audits | Zero vulnerabilities reported in the documented frontend/backend audit |
| SDK packaging | Three package files in dry run; no npm publication |

The test suite covers percentile calculations, API-key handling, cross-account isolation, concurrent error deduplication, alert cooldowns, authenticated socket access, deployment comparisons, bounded SDK delivery, and failure behavior.

### Instrumentation overhead

A documented local benchmark used 300 sequential localhost requests, a stub collector, Node.js v24.12.0, and Windows x64:

| Measurement | Baseline | With SDK |
| --- | ---: | ---: |
| Average response time | 0.501 ms | 0.853 ms |
| P95 response time | 0.890 ms | 1.385 ms |

This is a small, controlled development benchmark, not a production-load result. Collector traffic, concurrency, database latency, and host workload can change overhead considerably.

Evidence: [project audit](./PROJECT_AUDIT_REPORT.md) · [frontend redesign report](./FRONTEND_REDESIGN_REPORT.md) · [CI workflow](https://github.com/harxitsingh/TracePilot/actions/workflows/ci.yml).

## Deployment

Deployment preparation is included:

- **Backend:** `render.yaml` and production environment configuration.
- **Frontend:** Vite production build and `frontend/vercel.json` for client-side routing.
- **Database:** MongoDB Atlas with separate access controls and secure network connectivity.
- **Sessions:** Configure HTTPS cookies, permitted origins, and compatible SameSite behavior. Prefer same-site custom domains where possible.

The application and SDK are intended to be verified locally first. A hosted backend must use the deployed frontend's origin, and the frontend and instrumented applications must use the correct deployed API endpoint.

Read the [deployment guide](./docs/DEPLOYMENT.md) before hosting.

## Limitations and roadmap

TracePilot deliberately keeps its architecture primarily MERN-based. The following are boundaries of the current implementation and opportunities for further development.

| Current design | Potential extension |
| --- | --- |
| Bounded, best-effort in-memory SDK queue | Durable buffered delivery, sampling, and backpressure policies |
| Exact percentiles over raw durations | Approximate histograms or time-bucket rollups for larger workloads |
| Single backend alert scheduler | Distributed workers and idempotent alert scheduling |
| Process-level and Mongoose-only instrumentation | OpenTelemetry integration, external service spans, request waterfall |
| Project owner access model | Team workspaces, role-based access, audit history |
| Manual release markers and in-app alerts | CI/CD integration, automated regression detection, email/webhook notifications |
| Local package distribution | Versioned npm publication after package and security review |
| Password recovery UI without email delivery | Secure token-based recovery with an email provider |

Regex-based sanitization cannot identify every possible secret. Stateless logout clears the browser cookie but does not revoke a copied JWT before expiry unless the session is invalidated. No production-load, uptime, or enterprise-compliance guarantee is made.

## Documentation

| Guide | Contents |
| --- | --- |
| [Architecture](./docs/ARCHITECTURE.md) | Components, telemetry flow, system design |
| [API](./docs/API.md) | REST endpoints and Socket.IO contracts |
| [Database](./docs/DATABASE.md) | Collections, indexes, TTL retention |
| [Folder structure](./docs/FOLDER_STRUCTURE.md) | Module responsibilities and reading order |
| [Code walkthrough](./docs/CODE_WALKTHROUGH.md) | Implementation-level explanation |
| [SDK](./sdk/README.md) | Installation and instrumentation |
| [ShopAPI example](./examples/shop-api/README.md) | Actual monitoring integration |
| [Demo guide](./docs/DEMO_GUIDE.md) | Guided demonstration |
| [Deployment](./docs/DEPLOYMENT.md) | Hosting and configuration |
| [Learning guide](./LEARNING.md) | Beginner-friendly technical notes |
| [Interview guide](./docs/INTERVIEW.md) | System design and technical discussion |
| [Resume reference](./docs/RESUME.md) | Project description and scope |

---

<div align="center">

**TracePilot — Built for backend visibility and faster debugging.**

Developed by **[Harshit Singh](https://github.com/harxitsingh)**

</div>
