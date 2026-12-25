# TracePilot Architecture

TracePilot is an independent MERN-based Application Performance Monitoring (APM) platform for Node.js and Express.js applications.

---

## 1. High-Level Architecture

```mermaid
flowchart LR
  subgraph HostApp["Monitored Express App (e.g. ShopAPI :5001)"]
    Req["Incoming HTTP Request"]
    SDK["@tracepilot/express SDK\n(hrtime, AsyncLocalStorage,\nMongoose hooks, health timer)"]
    Queue["Bounded In-Memory Queue\n+ Batch Flusher"]
    ShopDB[("MongoDB\ntracepilot_shop_example")]
    Req --> SDK --> Queue
    SDK -.metadata only.-> ShopDB
  end

  subgraph Backend["TracePilot Server (:5000)"]
    Ingest["POST /api/ingest/events\n(API Key SHA-256 Auth)"]
    API["REST API\n(Auth, Projects, Keys,\nMonitoring, Alerts, Deploys)"]
    Socket["Socket.IO Server\n(JWT Cookie Auth +\nProject Rooms)"]
    Alerts["Alert Evaluator\n(60s setInterval, unref)"]
    TPDB[("MongoDB Atlas\ntracepilot")]
    Ingest --> TPDB
    Ingest --> Socket
    API <--> TPDB
    Alerts <--> TPDB
    Alerts --> Socket
  end

  subgraph Frontend["TracePilot Client (:5173)"]
    UI["React 18 + Vite + Tailwind\nRecharts + Lazy Routes"]
    Demo["Isolated ShopAPI\nDemo Mode (mockData.js)"]
  end

  Queue -- "HTTP POST + x-tracepilot-key" --> Ingest
  UI -- "Axios (withCredentials)" --> API
  UI <-- "WebSocket (cookie auth)" --> Socket
```

---

## 2. Component Responsibilities

| Component | Path | Responsibility |
| --- | --- | --- |
| **React Frontend** | `frontend/` | Landing page, auth flows, protected monitoring dashboard, charts, lazy-loaded routes, and isolated `ShopAPI` Demo Mode. |
| **Express Backend** | `backend/` | User auth (JWT cookie), project/key CRUD, telemetry ingestion, MongoDB aggregations, Socket.IO streaming, alert scheduler, deployment comparison. |
| **Monitoring SDK** | `sdk/` | Zero-dependency local Express middleware (`@tracepilot/express`) capturing latency, normalized routes, errors, process health, and Mongoose op metadata. |
| **Example App** | `examples/shop-api/` | Standalone Express + Mongoose app using a separate database (`tracepilot_shop_example`), control panel, and bounded traffic generator. |

---

## 3. Core Flows

### Authentication Flow
```mermaid
sequenceDiagram
  participant B as Browser (React)
  participant S as Express (/api/auth)
  participant DB as MongoDB (users)

  B->>S: POST /api/auth/login (email, password)
  S->>DB: findOne({ email }).select('+password')
  DB-->>S: User doc with bcrypt hash
  S->>S: bcrypt.compare(password, hash)
  S->>S: jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' })
  S-->>B: 200 OK + Set-Cookie: tracepilot_token (HttpOnly, SameSite, Secure in prod)
  B->>S: GET /api/auth/me (cookie sent automatically)
  S->>S: verify JWT + check passwordChangedAt
  S-->>B: 200 OK { user }
```

### Project Creation & API Key Generation Flow
```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Express (/api/projects)
  participant DB as MongoDB (projects, apikeys)

  B->>S: POST /api/projects (name, description, environment)
  S->>DB: Insert Project with ownerId = req.user._id
  DB-->>S: Project created
  S-->>B: 201 Created

  B->>S: POST /api/projects/:id/keys (name)
  S->>DB: Verify Project.ownerId === req.user._id
  S->>S: crypto.randomBytes(32) -> tp_live_<64 hex>
  S->>S: SHA-256 hash -> keyHash (raw key NOT stored)
  S->>DB: Insert ApiKey { projectId, name, keyHash, keyPrefix, status: 'active' }
  S-->>B: 201 Created { rawKey (shown once!), apiKey (masked) }
```

### SDK Integration & Telemetry Ingestion Flow
```mermaid
sequenceDiagram
  participant App as ShopAPI Express App
  participant SDK as @tracepilot/express
  participant Ingest as POST /api/ingest/events
  participant DB as MongoDB (tracepilot)
  participant IO as Socket.IO Room

  App->>SDK: app.use(monitor)
  App->>App: Route executes inside AsyncLocalStorage({ requestId })
  App-->>SDK: res.on('finish') fires
  SDK->>SDK: Compute hrtime durationMs + normalizePath(req)
  SDK->>SDK: Enqueue into bounded queue (maxQueueSize)
  SDK->>Ingest: Batch POST { events } + x-tracepilot-key
  Ingest->>DB: verifyApiKey(SHA-256 + timingSafeEqual + active)
  DB-->>Ingest: { projectId } (client projectId ignored)
  Ingest->>DB: insertMany(ordered: false) deduped by eventId
  Ingest->>IO: emitToProject(projectId, 'request:new', payload)
  Ingest-->>SDK: 202 Accepted
```

### Real-Time Dashboard (Socket.IO) Flow
1. Authenticated client calls `getSocket()` with `withCredentials: true`.
2. Socket.IO handshake parses `tracepilot_token` cookie, verifies JWT, loads user, and checks `passwordChangedAt`.
3. Client emits `project:join` with `projectId`.
4. Server queries `Project.findOne({ _id: projectId, ownerId: socket.user._id })`.
5. If authorized, server leaves any previous `project:*` room and joins `project:<id>`.
6. Ingest controller and alert evaluator emit `request:new`, `error:new`, `health:update`, and `alert:triggered` only to `project:<id>`.

### Error Capture & Grouping Flow
1. SDK `monitor.captureError(err, req, res, next)` sanitizes `name`, `message`, and (only if `captureStack: true`) `stackTrace`.
2. Backend also auto-groups any HTTP `5xx` request even without an explicit stack trace.
3. Server computes deterministic fingerprint: `SHA-256(projectId | errorType | method | endpoint | normalizedMessage).slice(0, 32)` (digits replaced with `#`).
4. Server upserts into `errorlogs` with `$inc: { occurrences: 1 }` and emits `error:new`.

### Database Monitoring Flow
1. Host app calls `monitor.monitorMongoose(mongoose)` **before** defining/requiring Mongoose models.
2. Plugin attaches `pre`, `post` (success), and 3-arg `post` (error) hooks for 11 operations (`find`, `findOne`, `findOneAndUpdate`, `findOneAndDelete`, `updateOne`, `updateMany`, `deleteOne`, `deleteMany`, `countDocuments`, `aggregate`, `save`).
3. Only `modelName`, `operation`, `durationMs`, `success`, `timestamp`, and `AsyncLocalStorage` `requestId` are queued — never documents or query values.

### Alert Evaluation Flow
1. `startAlertScheduler(60000)` runs every 60 seconds with an `.unref()`'d timer.
2. Loads all enabled `AlertRule` documents (`error_rate`, `avg_latency`, `p95_latency`, `memory_mb`, `missing_heartbeat`).
3. Checks `cooldownMinutes`, gathers data inside `windowMinutes`, verifies `minSamples`.
4. If threshold exceeded: creates `AlertHistory`, updates `rule.lastTriggeredAt`, and emits `alert:triggered`.

### Deployment Comparison Flow
1. User registers a deployment marker (`version`, `deployedAt`, `description`, `commitHash`, `windowMinutes`).
2. `GET /api/projects/:id/deployments/:deploymentId/compare` computes two equal windows: `[deployedAt - W, deployedAt)` and `[deployedAt, deployedAt + W)`.
3. Returns `before`, `after`, `deltas`, `insufficientData` (true if either window has 0 requests), and an explicit correlation-vs-causation note.
