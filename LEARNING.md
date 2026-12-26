# TracePilot — Learning & Interview Guide

This guide explains how **TracePilot (Phase 1)** works in simple English so you can understand every file and confidently explain it during placements and software engineering interviews.

---

## 1. How React Components Work

In React, the UI is split into small, reusable JavaScript functions called **components** that return JSX (HTML-like syntax).

- **Example (`MetricCard.jsx`)**: Instead of copy-pasting the same KPI card HTML 4 times on the Overview page, we created one `<MetricCard />` component and pass different **props** (`title`, `value`, `delta`, `icon`).
- **Example (`DataTable.jsx`)**: Accepts `columns` and `rows` as props so Overview, Live Requests, Endpoints, Performance, Database, and Deployments all share the exact same clean dark table styling.
- **State (`useState`)**: Stores data that changes over time—like search text, selected filters, open modals, or whether a password is visible. Whenever state updates, React re-renders only the parts of the screen that changed.

---

## 2. How Routing Works (`React Router DOM`)

Routing lets users switch pages without reloading the browser (Single Page Application).

In `src/main.jsx`, we wrap `<App />` inside `<BrowserRouter>`. Then in `src/App.jsx`:
- `<Route path="/" element={<Home />} />` renders the landing page.
- `<Route path="/login" element={<Login />} />` renders the login page.
- `<Route path="/dashboard" element={<Sidebar />}>` uses a **nested layout route**. The `Sidebar` component renders the sidebar and topbar once, and `<Outlet />` inside `Sidebar.jsx` swaps in whichever child page is active (`Overview`, `LiveRequests`, `Endpoints`, etc.).

---

## 3. How Authentication Context Works (`AuthContext.jsx`)

Passing user info, active project, and time range down through 10 components using props is called **prop drilling**. React's **Context API** (`createContext` + `useContext`) solves this cleanly without needing Redux or Zustand.

`AuthContext.jsx` stores:
- `user` (only non-sensitive demo details: name, email, role, demo token)
- `projects` & `selectedProjectId` (so switching from **ShopAPI** to another project updates the entire dashboard)
- `timeRange` (`1h`, `24h`, `7d`, `30d`)

**Important security rule:** Passwords are **never** stored in `localStorage`. In Phase 1, `login()` and `register()` are mock functions simulating network delay.

---

## 4. How Mock Data Works (`mockData.js`)

All fake telemetry is kept in **one central file**: `src/data/mockData.js`.
Why is this good design?
1. Components stay small and focused on UI, not huge hardcoded arrays.
2. When you add a backend in Phase 2, you won't have to hunt through 15 pages to remove sample arrays.
3. The helper `getMetricsByRange(range, projectId)` deterministically computes KPIs and chart series for `1h`, `24h`, `7d`, and `30d` so filters feel genuinely alive.

---

## 5. How Charts Work (`Charts.jsx` with Recharts)

Every graph uses **Recharts**, wrapped in `<ResponsiveContainer width="100%" height="100%">` so charts resize automatically on mobile and desktop.

- **AreaChart**: Request volume over time & CPU/memory trends.
- **LineChart**: Response time (Avg, P95, P99) & event loop delay.
- **BarChart**: Error rate spikes, collection query times, and Deployment Version comparisons.
- **PieChart (Donut)**: HTTP status distribution (`2xx`, `3xx`, `4xx`, `5xx`).

We created one reusable `ChartTooltip` component so hovering any chart displays a consistent dark tooltip using JetBrains Mono for numbers.

---

## 6. How `useEffect` Simulates Live Requests (`LiveRequests.jsx`)

In `LiveRequests.jsx`, we use React's `useEffect` hook with JavaScript's `setInterval`:

```js
useEffect(() => {
  if (isPaused) return;

  const intervalId = setInterval(() => {
    const nextRequest = createSimulatedRequest();
    setRequests((prev) => [nextRequest, ...prev.slice(0, 99)]);
  }, 2200);

  // Cleanup function runs when paused or leaving the page
  return () => clearInterval(intervalId);
}, [isPaused]);
```

- Every 2.2 seconds, a new mock API request is added to the front of the array.
- `.slice(0, 99)` caps the list at 100 items so browser memory never grows forever.
- Returning `() => clearInterval(intervalId)` prevents **memory leaks** and duplicate timers when the user pauses the stream or navigates away.

---

## 7. How the Frontend Will Connect to Express Later (Phase 2)

Look at `src/services/api.js`. We already configured an **Axios instance** (`apiClient`) with `baseURL` and a request interceptor that attaches the `Authorization` header.

Currently, helper functions like `fetchEndpoints()` return data from `mockData.js`. In Phase 2, you simply swap the inside of each function:

```js
// Phase 1 (Now)
export async function fetchEndpoints() {
  return initialEndpoints;
}

// Phase 2 (With Express Backend)
export async function fetchEndpoints() {
  const response = await apiClient.get('/endpoints');
  return response.data;
}
```

And the future `@tracepilot/express` middleware will hook into `res.on('finish', ...)` to record request latency without slowing down the user's API response.

---

## 8. Important Interview Questions & Short Answers

**Q1: Why did you choose Context API instead of Redux?**
> Our global state is small (demo session, selected project, and time range). Context API + `useState` is built into React, avoids extra boilerplate and dependencies, and keeps the app easy to maintain.

**Q2: What is the difference between Average latency and P95/P99 latency?**
> Average can hide slow outliers. P95 latency means 95% of requests finished faster than that number—so P95 and P99 expose the worst user experiences.

**Q3: Why do you return a cleanup function from `useEffect` in `LiveRequests.jsx`?**
> Without `clearInterval(intervalId)`, timers keep running after a component unmounts or re-runs, causing memory leaks, wasted CPU, and duplicate requests appearing in state.

**Q4: What is `COLLSCAN` in MongoDB monitoring?**
> `COLLSCAN` means MongoDB scanned every document in the collection because no matching index existed. Adding a compound index usually drops query time dramatically.

**Q5: How does the Deployment Comparison page detect regressions?**
> For each endpoint, it computes `diffMs = targetMs - baseMs` and percentage change. Negative diffs (faster) render green as **improved**; positive diffs (slower) render red as **degraded**.

**Q6: How did you structure your API layer so switching from mock data to a real backend is easy?**
> All data access is separated into `src/services/api.js` using Axios, and sample data lives in `src/data/mockData.js`. UI components stay decoupled from where the data comes from.

**Q7: Why shouldn't you store passwords in `localStorage`?**
> Anything in `localStorage` can be read by JavaScript on the page, making it vulnerable to XSS attacks. Real auth should hash passwords with bcrypt on the backend and issue short-lived tokens (ideally inside `HttpOnly` cookies).

**Q8: How would you prevent your monitoring SDK from slowing down the user's Express app in Phase 2?**
> Measure elapsed time inside `res.on('finish')` (after the response is already sent to the client), buffer events in memory, and flush batches asynchronously in the background.


---

# Phase 2: Backend, MongoDB & Real User Authentication

Phase 2 adds a real **Node.js + Express.js + MongoDB** backend inside `TracePilot/backend/` and replaces mock login/register with real **HTTP-only JWT cookie authentication**.

---

## 9. Core Backend Concepts (Simple English)

- **Node.js**: A JavaScript runtime built on Chrome's V8 engine that lets us run JavaScript on the server (outside the browser).
- **Express.js**: A lightweight web framework for Node.js that helps us define routes (`GET /api/health`, `POST /api/auth/login`), parse JSON, attach middleware, and return HTTP responses cleanly.
- **MongoDB**: A NoSQL document database that stores data as flexible JSON-like documents (inside collections) instead of rigid SQL rows and tables.
- **Mongoose**: An ODM (Object Data Modeling) library for MongoDB. It lets us define schemas (rules like `required`, `unique`, `minlength`), run hooks (`pre('save')`), and query MongoDB cleanly in JavaScript.
- **MVC Architecture**: Stands for **Model – View – Controller**.
  - **Model (`models/User.js`)**: Defines data structure, validation, password hashing, and database rules.
  - **View (React `frontend/`)**: Displays the UI to the user.
  - **Controller (`controllers/authController.js`)**: Contains the business logic for each route (validate input, check password, issue cookie, return response).
  - **Routes (`routes/authRoutes.js`)**: Maps URLs + HTTP methods to controller functions.
- **Middleware**: A function with `(req, res, next)` that runs *between* receiving a request and sending a response. TracePilot uses middleware for JSON parsing, cookies, CORS, CSRF origin checking, rate limiting, JWT authentication (`protect`), and centralized error handling.

---

## 10. Security Concepts: JWT, bcryptjs & HTTP-Only Cookies

- **bcryptjs (Password Hashing)**:
  - We NEVER store plaintext passwords in MongoDB.
  - Before saving a user, `bcrypt.genSalt(10)` creates a random salt and `bcrypt.hash(password, salt)` turns `"Password123"` into an irreversible hash like `"$2a$10$..."`.
  - On login, `bcrypt.compare(enteredPassword, storedHash)` checks if they match without ever reversing the hash.
- **JWT (JSON Web Token)**:
  - A signed string proving *who* the user is (it stores only `{ id: user._id }`, never passwords).
  - Signed with `process.env.JWT_SECRET` so attackers cannot forge or edit it.
  - Expires automatically after 7 days (`expiresIn: '7d'`).
- **HTTP-Only Cookies vs `localStorage`**:
  - Storing JWT in `localStorage` exposes it to XSS (malicious JavaScript on the page could read `localStorage.getItem('token')`).
  - Storing JWT in an **`httpOnly: true` cookie** means the browser automatically sends it with API requests, **while JavaScript cannot read it at all**.
  - `secure: true` (in production) ensures the cookie is only sent over HTTPS.
  - `sameSite` + our `verifyOrigin` middleware protect state-changing requests (`POST`, `PUT`, `DELETE`) against CSRF attacks.
- **Invalidating Old Sessions on Password Change**:
  - When a user changes their password, `user.passwordChangedAt = new Date()` is saved.
  - `authMiddleware.js` compares the JWT's issued-at timestamp (`decoded.iat`) against `passwordChangedAt`. Any older token is immediately rejected with `401 Unauthorized`.

---

## 11. Step-by-Step Authentication Flows

### Registration (`POST /api/auth/register`)
1. React sends `{ name, email, password }` via Axios (`withCredentials: true`).
2. `authLimiter` checks this IP hasn't exceeded 25 attempts in 15 minutes.
3. `register` controller trims input, lowercases email, and validates length/format.
4. Checks `User.findOne({ email })` — returns `409 Conflict` if already registered.
5. Calls `User.create(...)` → Mongoose `pre('save')` hashes the password with `bcryptjs`.
6. Backend signs a JWT and attaches it in an HTTP-only cookie (`tracepilot_token`).
7. Returns `201 Created` with sanitized user data (`toSafeObject()`, never password).
8. React stores the returned user object in `AuthContext` state (no JWT in `localStorage`).

### Login (`POST /api/auth/login`)
1. React sends `{ email, password, remember }`.
2. Backend queries `User.findOne({ email }).select('+password')` (because `password` has `select: false`).
3. If user doesn't exist OR `comparePassword` returns `false`, returns the **same generic error**: `"Invalid email or password."` (prevents attackers from discovering valid emails).
4. Signs JWT, sets HTTP-only cookie, returns `200 OK` with sanitized user info.

### Complete Authentication Request Flow

```text
React Form (Login.jsx)
  -> Axios (frontend/src/services/api.js, withCredentials: true)
  -> Express (backend/server.js: express.json -> cookieParser -> cors -> verifyOrigin)
  -> Rate Limiter (backend/routes/authRoutes.js)
  -> Controller (backend/controllers/authController.js)
  -> Mongoose Model (backend/models/User.js -> MongoDB)
  -> HTTP-Only Cookie Set-Cookie: tracepilot_token=<jwt>; HttpOnly; SameSite=Lax
  -> React AuthContext updates `user` state -> redirects to /dashboard
```

### How Protected Routes & Page Refresh Work
- On every page load, `AuthContext` calls `GET /api/auth/me` (unless in Demo Mode).
- The browser automatically sends the HTTP-only cookie.
- `protect` middleware verifies the cookie and returns the user, keeping you logged in across refreshes.
- `ProtectedRoute.jsx` shows a loading spinner while `authLoading` is `true`, allows access if `user` exists OR `isDemo` is `true`, and otherwise redirects to `/login`.

### How Real Users & Demo Users Stay Isolated
- **Demo Mode** sets a non-sensitive `sessionStorage` flag (`tracepilot_demo_mode = 'true'`), skips `GET /api/auth/me`, shows mock ShopAPI data, and disables real profile/password updates.
- **Real Users** authenticate against MongoDB and start with a clean empty workspace until they create a project and send real telemetry using the local SDK — never fake monitoring statistics.

---

## 12. Purpose of Every Backend File

| File | Purpose |
| --- | --- |
| `backend/server.js` | Entry point: loads `.env`, sets up Express middleware, CORS, `/api/health`, routes, error handlers, and connects MongoDB before listening. |
| `backend/config/db.js` | Reusable Mongoose connection helper (`connectDB`) that never logs credentials. |
| `backend/models/User.js` | User schema (`name`, `email`, `password`, `passwordChangedAt`, timestamps), bcrypt `pre('save')` hook, `comparePassword`, and `toSafeObject`. |
| `backend/controllers/authController.js` | Handlers for `register`, `login`, `logout`, `getCurrentUser`, `updateProfile`, and `changePassword`. |
| `backend/middleware/authMiddleware.js` | `protect` (verifies JWT cookie & password change timestamp) and `verifyOrigin` (CSRF origin guard). |
| `backend/middleware/errorMiddleware.js` | `notFound` (404) and centralized `errorHandler` converting Mongoose/JWT errors into clean JSON. |
| `backend/routes/authRoutes.js` | Defines `/api/auth/*` routes and applies `express-rate-limit` to `/register` and `/login`. |
| `backend/.env.example` | Template listing required environment variables without secrets. |

---

## 13. Phase 2 Interview Questions & Short Answers

**Q1: Why is `withCredentials: true` required in Axios?**
> Because the frontend (`localhost:5173`) and backend (`localhost:5000`) are different origins. Browsers only send and save cookies across origins when the client sets `withCredentials: true` and the server enables `cors({ origin: CLIENT_URL, credentials: true })`.

**Q2: Why do we use `select: false` on the `password` field in Mongoose?**
> So normal queries like `User.findById(id)` automatically omit the password hash, preventing accidental exposure in API responses. We only opt back in via `.select('+password')` during login and password change.

**Q3: Why return `"Invalid email or password."` for both missing user and wrong password?**
> To prevent *user enumeration*. If you returned `"Email not found"`, attackers could discover which email addresses have accounts on your platform.

**Q4: How do you invalidate an existing JWT cookie if a user changes their password?**
> Since JWTs are stateless, we store `passwordChangedAt` on the `User` document and compare it with the token's `iat` claim inside auth middleware. Any token issued before `passwordChangedAt` is rejected with `401`.

**Q5: Why should the server start listening only AFTER `connectDB()` succeeds?**
> If Express starts accepting requests before MongoDB is ready, every database route will fail or hang. Awaiting `connectDB()` first guarantees the API is actually healthy when it binds to port 5000.

**Q6: What is the difference between `401 Unauthorized` and `403 Forbidden`?**
> `401` means the server doesn't know who you are (missing, invalid, or expired auth cookie). `403` means the request is understood but blocked by a policy or permission rule (for example, our CSRF origin check rejecting an unknown origin).

**Q7: What happens when a user submits an invalid `Origin` header on a `POST` request?**
> `verifyOrigin` middleware checks `req.headers.origin` against `CLIENT_URL` and responds `403 Forbidden`, adding defense-in-depth alongside `SameSite` cookies against CSRF attacks.


---

## 14. Axios, CORS & Frontend-to-Backend Communication

- **Axios (`frontend/src/services/api.js`)**: A Promise-based HTTP client configured with:
  - `baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'`
  - `withCredentials: true` (required so the browser attaches/accepts HTTP-only cookies across ports)
- **CORS (Cross-Origin Resource Sharing)**:
  - Because React (`http://localhost:5173`) and Express (`http://localhost:5000`) run on different ports, browsers treat them as different **origins** and block cookie requests unless Express explicitly allows `CLIENT_URL` with `credentials: true`:
    ```js
    app.use(cors({ origin: CLIENT_URL, credentials: true }));
    ```
  - You cannot use `origin: '*'` when `credentials: true` is enabled — you must name the exact frontend origin.
- **How Frontend & Backend Stay Connected**:
  1. User submits a form (e.g., Login or Settings) in React.
  2. Component calls a helper in `AuthContext.jsx`.
  3. `AuthContext` calls a function in `frontend/src/services/api.js` using Axios.
  4. Express parses JSON/cookies, checks CORS & `Origin`, runs rate limiter & JWT `protect` middleware, talks to MongoDB via Mongoose, and sends JSON + `Set-Cookie` back.
  5. React updates state and displays loading indicators, validation errors, or the updated dashboard.
- **Important Interview Tip — Refreshing the Page**:
  - React state resets on F5/refresh. Our `AuthContext` solves this by calling `GET /api/auth/me` once on startup. The browser automatically attaches the HTTP-only cookie, Express verifies the JWT and returns the user, and the user stays logged in without ever storing a token in `localStorage`.


---

## 15. Verified Phase 2 Completion Status

Phase 2 is **complete and verified** against live **MongoDB Atlas** (`db: tracepilot`):

- **Database & Runtime**: Connected to MongoDB Atlas using `mongoose@9.13.6` with `{ dbName: 'tracepilot' }` enforced in `backend/config/db.js`.
- **Health Check**: `GET /api/health` returns `HTTP 200` with `status: "ok"`.
- **Authentication Verified (18/18 checks passed)**:
  - Registration normalizes email, enforces 8+ character password, hashes password with `bcryptjs` via Mongoose 9 async `pre('save')` hook, and sets an `HttpOnly; SameSite=Lax` cookie (`tracepilot_token`).
  - Duplicate email (`409`), invalid email (`400`), weak password (`400`), wrong login (`401` generic message), unauthorized `/me` (`401`), and cross-origin CSRF `POST` (`403`) are all rejected properly.
  - Profile updates persist directly in Atlas (`tracepilot.users`).
  - Password changes re-hash the password, clear the cookie, and invalidate previous JWT tokens via `passwordChangedAt`.
  - Temporary test accounts were deleted after verification.
- **Demo Isolation**: Demo Mode uses **ShopAPI** mock data and stays strictly separated from real MongoDB user accounts.
- **Security Audit**: Resolved all 4 backend advisories cleanly without `npm audit fix --force` (`mongoose` upgraded to `^9.13.6` and `minimatch` overridden to `^11.0.21`). Both `backend/` and `frontend/` report **`0 vulnerabilities`**.
- **Next Phases (3–8)**: See Sections 16–27 below for the completed Project Management, API Keys, SDK, Real-Time Analytics, Error Tracking, Health/DB Monitoring, Alerts, and Deployment Tracking implementations.


---

# Phase 3: Project Management & Secure API Keys

Phase 3 lets authenticated users create real MongoDB projects, switch between them across the dashboard, and generate/revoke/regenerate cryptographically secure **SHA-256 hashed API keys** — while keeping **ShopAPI** Demo Mode completely isolated.

---

## 16. Project Schema, API Key Schema & MongoDB Relationships

- **`Project` (`backend/models/Project.js`)**:
  - `ownerId` (`ObjectId`, `ref: 'User'`, indexed) → links every project to one owning user (**One-to-Many**: one User owns many Projects).
  - `name` (required, 2–80 chars), `description` (optional, max 300 chars), `environment` (`development` | `staging` | `production`), `timestamps: true`.
  - Compound index `{ ownerId: 1, createdAt: -1 }` makes listing a user's projects fast.
- **`ApiKey` (`backend/models/ApiKey.js`)**:
  - `projectId` (`ObjectId`, `ref: 'Project'`, indexed) → links every key to one project (**One-to-Many**: one Project has many API keys).
  - `name`, `keyHash` (`unique`, `select: false` — never returned by normal queries), `keyPrefix` (safe masked prefix like `tp_live_a1b2c3d4`), `status` (`active` | `revoked`), `revokedAt`, `createdAt`.
  - Compound index `{ projectId: 1, createdAt: -1 }` speeds up listing keys inside a project.
- **Cascade Delete Safety**: In `DELETE /api/projects/:id`, we run `ApiKey.deleteMany({ projectId: project._id })` **before** deleting the project so no orphaned active keys are ever left behind in MongoDB.

---

## 17. Authentication vs Authorization & Project Ownership

- **Authentication** (*Who are you?*): Handled by `protect` middleware verifying the HTTP-only JWT cookie and setting `req.user`.
- **Authorization** (*Are you allowed to touch this resource?*): Handled by `findOwnedProject(projectId, req.user._id, res)` in `projectController.js`:
  1. Invalid ObjectId → `400 Bad Request`
  2. Project does not exist → `404 Not Found`
  3. `project.ownerId !== req.user._id` → `403 Forbidden`
- Every API key action also checks `{ _id: keyId, projectId: project._id }` so a user cannot revoke/regenerate a key from Project A using Project B's URL.

---

## 18. API Keys vs JWT, SHA-256 Hashing & Safe Rotation

| Aspect | JWT (User Session) | API Key (Server-to-Server) |
| --- | --- | --- |
| Used by | Human user in browser | Express backend (local `@tracepilot/express` SDK) |
| Storage on client | HTTP-only cookie | `.env` (`TRACEPILOT_API_KEY`) |
| Storage in MongoDB | Not stored (stateless, signed with `JWT_SECRET`) | Stored as **SHA-256 hash only** (`keyHash`) |
| Lifespan | 7 days (expires automatically) | Active until manually revoked or regenerated |

- **Why SHA-256 instead of bcrypt for API keys?**
  - Passwords chosen by humans are short/weak, so they need a *slow* salted hash (`bcryptjs`).
  - API keys generated with `crypto.randomBytes(32)` already have **256 bits of random entropy** (impossible to brute-force), and we need fast deterministic lookup by hash on every future telemetry request.
- **Key Generation & Verification (`backend/utils/apiKey.js`)**:
  - `generateRawApiKey()` → `tp_live_` + 64 random hex characters.
  - `hashApiKey(rawKey)` → SHA-256 hex digest saved in `ApiKey.keyHash`.
  - Raw key is returned **once** inside the `POST` response and never stored in MongoDB, `localStorage`, or logs.
  - `verifyApiKey(rawKey)` hashes the incoming key, queries `{ keyHash, status: 'active' }`, and checks equality using `crypto.timingSafeEqual`.
- **Safe Regeneration**: Inserts the **new** active key first; only after that succeeds does it mark the **old** key `revoked`. If revoking the old key fails, it deletes the new key cleanly so the user is never locked out.

---

## 19. Frontend-to-Backend Data Flow (Phase 3)

1. `AuthContext.jsx` loads real projects via `GET /api/projects` right after `GET /api/auth/me` succeeds.
2. Only the **selected project ID** (non-sensitive) is saved in `localStorage`, validated against the user's real project list, and cleared on logout.
3. `Projects.jsx` supports Create, Edit, Search, and Delete confirmation modals wired to `/api/projects`.
4. `ApiKeys.jsx` fetches masked keys for the active project, displays generated/regenerated secrets in a **one-time modal**, confirms Revoke & Regenerate actions, and includes a project-specific integration guide (SDK marked **Planned for Phase 4**).
5. On monitoring pages, real users see `"No monitoring data yet. Connect your application to get started."` — never fake stats. Demo Mode (`ShopAPI`) stays strictly client-side.

---

## 20. Phase 3 Interview Questions & Short Answers

**Q1: Why do you store only a SHA-256 hash of API keys instead of plaintext?**
> If the database is ever leaked, attackers only see one-way hashes and cannot impersonate customer servers. The raw key is returned once at creation time.

**Q2: What is the difference between authentication and authorization?**
> Authentication verifies identity (JWT cookie → `req.user`). Authorization checks permissions (verifying `project.ownerId` matches `req.user._id` before reading, editing, or deleting).

**Q3: Why use `crypto.randomBytes(32)` instead of `Math.random()`?**
> `Math.random()` is not cryptographically secure and can be predicted. `crypto.randomBytes(32)` uses OS-level randomness to produce 256 bits of unpredictable entropy.

**Q4: Why does `regenerateApiKey` create the new key before revoking the old key?**
> If the database write fails while creating the new key, the existing active key stays intact instead of causing an outage. If revoking the old key fails afterward, we roll back by deleting the new key.

**Q5: Why should project deletion remove associated API keys first?**
> To avoid orphaned active API keys remaining in MongoDB after their parent project no longer exists.


---

# Phases 4–8: SDK, Real-Time Analytics, Errors, Health, DB, Alerts & Deployments

## 21. Express Middleware & Monitoring SDK (`sdk/index.js`)

`@tracepilot/express` is a **local, zero-dependency** Express middleware package (NOT published to npm yet):
- Uses `process.hrtime.bigint()` (a monotonic clock unaffected by system time adjustments) to measure exact request duration in milliseconds.
- Attaches to `res.on('finish')` so it records status code and duration **after** the response leaves the server — never blocking normal requests.
- Buffers events in a **bounded in-memory queue**, sends batches via native `fetch` with `AbortController` timeouts and limited retries, and `.unref()`s its timers so the monitored app can shut down cleanly.
- **Privacy by design**: Never reads or sends passwords, `Authorization` headers, cookies, payment fields, request/response bodies, query strings, or database documents.

---

## 22. Telemetry Ingestion & Event Batching (`POST /api/ingest/events`)

1. The SDK sends `{ events: [...] }` with header `x-tracepilot-key: tp_live_...`.
2. Express verifies the key using `verifyApiKey()` (SHA-256 hash + `crypto.timingSafeEqual` + `status === 'active'`).
3. `projectId` is derived **strictly from the verified API key record** — any client-supplied `projectId` is ignored.
4. High-volume collections (`requestevents`, `servermetrics`, `dbmetrics`) enforce a **7-day MongoDB TTL index** (`expireAfterSeconds: 604800`) to conserve MongoDB Atlas Free Tier storage.
5. Each event carries a unique `eventId` so retried batches never create duplicate rows.

---

## 23. MongoDB Aggregation, P95 / P99 Latency & Socket.IO

- **MongoDB Aggregation Pipelines** (`$match` → `$group` → `$sort`) compute total requests, error rate, success rate, RPM, time-series buckets, and endpoint-level latency directly inside MongoDB.
- **Nearest-Rank Percentiles (`P95`, `P99`)**:
  - Sort all durations ascending: `[d0, d1, ..., dn-1]`.
  - Pick index `ceil((p / 100) * n) - 1`.
  - P95 exposes the slowest 5% of requests that averages easily hide.
- **30-Day Retention Notice**: When a user selects `30d`, the API sets `exceedsRetention: true` and the dashboard honestly warns that stored telemetry is retained for 7 days.
- **Authenticated Socket.IO (`backend/services/socket.js`)**:
  - Authenticates every handshake using the exact same HTTP-only JWT cookie (`tracepilot_token`).
  - Verifies project ownership before allowing `socket.join('project:<id>')`.
  - Leaves previous project rooms when switching projects so real-time events never leak across accounts or projects.

---

## 24. Error Fingerprinting (`ErrorLog`)

- Express errors captured via `monitor.captureError` and HTTP `5xx` responses are normalized (stripping tokens, emails, connection strings, and numeric noise).
- A deterministic **SHA-256 fingerprint** of `projectId | errorType | method | endpoint | normalizedMessage` groups identical occurrences into one `ErrorLog` record with `occurrences`, `firstSeen`, `lastSeen`, and `unresolved` / `resolved` status.
- Stack traces are stored only when explicitly opted in via `captureStack: true`.

---

## 25. Process Health & Mongoose Operation Monitoring

- **Process Health (`ServerMetric`)**: Uses native Node.js `process.cpuUsage()`, `process.memoryUsage()`, `process.uptime()`, and `perf_hooks.monitorEventLoopDelay()`. These are **process-level** metrics (only your Node.js process), not whole-machine OS stats.
- **Mongoose Monitoring (`monitor.monitorMongoose(mongoose)`)**: Attaches lightweight `pre`/`post` schema hooks capturing ONLY `modelName`, `operation`, `durationMs`, `success`, `timestamp`, and `requestId` (via `AsyncLocalStorage`). Never captures documents, query values, or connection strings.

---

## 26. Alert Evaluation & Deployment Comparison

- **Scheduled Alerts (`backend/services/alertEvaluator.js`)**: Runs every 60 seconds using `.unref()`'d `setInterval`. Evaluates `error_rate`, `avg_latency`, `p95_latency`, `memory_mb`, and `missing_heartbeat` rules while respecting:
  - `windowMinutes` (evaluation window)
  - `minSamples` (avoids false alarms on tiny traffic)
  - `cooldownMinutes` (prevents duplicate alert spam)
- Triggered alerts write to `AlertHistory` and emit `alert:triggered` over Socket.IO to the project owner's notification bell.
- **Deployment Tracking (`Deployment`)**: Stores version markers (`version`, `deployedAt`, `commitHash`, `description`, `windowMinutes`). Compares equal windows **before** and **after** `deployedAt`. Honestly flags `insufficientData` when either window has zero requests and explicitly notes that correlation does not prove causation.

---

## 27. Key Interview Questions (Phases 4–8)

**Q1: Why use `process.hrtime.bigint()` instead of `Date.now()` for latency?**
> `Date.now()` can jump forward/backward when the OS syncs its clock (NTP). `process.hrtime.bigint()` is monotonic and provides nanosecond precision.

**Q2: Why derive `projectId` from the API key on the server instead of trusting `req.body.projectId`?**
> A client could spoof any `projectId` in the JSON body to poison another user's dashboard. Deriving it from the verified API key guarantees strong tenant isolation.

**Q3: Why do we set a 7-day TTL index on `RequestEvent`?**
> Telemetry grows rapidly. A MongoDB TTL index automatically removes documents older than 7 days in the background without extra cron scripts, keeping Atlas Free Tier storage bounded.

**Q4: How do you prevent Socket.IO from leaking live requests between users?**
> Authenticate the WebSocket handshake with the HTTP-only JWT cookie, verify `Project.ownerId === socket.user._id` inside `project:join`, and leave prior `project:*` rooms on switch.

**Q5: How does deployment comparison avoid misleading conclusions?**
> It compares equal time windows immediately before and after the deploy timestamp, flags `insufficientData` when traffic is missing, and states that metric shifts show correlation rather than proven causation.

---

# Phases 9–13: Standalone Example App, Code Splitting, Automated Tests & Deployment Prep

## 28. What APM Means & Why TracePilot Exists
**Application Performance Monitoring (APM)** continuously measures how a live backend behaves — request latency, error rates, slow database operations, and process health — so developers spot regressions before users complain. TracePilot monitors Node.js + Express apps without relying on paid SaaS collectors.

## 29. Standalone Example App (`examples/shop-api/`)
- Demonstrates TracePilot monitoring a **separate external Express + Mongoose application** on port `5001`.
- Uses its **own MongoDB database (`tracepilot_shop_example`)** so business documents (`products`, `orders`) never mix with TracePilot telemetry (`tracepilot`).
- Registers `monitor.monitorMongoose(mongoose)` **before** requiring models because `mongoose.plugin()` only applies to schemas compiled *after* registration.
- Includes a vanilla HTML/CSS/JS control panel, bounded traffic generator (`generateTraffic.js`), and disables `/api/demo/*` simulation routes with HTTP `403` when `NODE_ENV=production`.

## 30. Route-Level Code Splitting (`frontend/src/App.jsx` & `vite.config.js`)
- `React.lazy()` + `<Suspense>` load dashboard/auth pages only when visited, keeping the initial landing page fast.
- `manualChunks` in `vite.config.js` separates `react-vendor`, `charts` (Recharts), and `icons` (Lucide), shrinking the **main JavaScript chunk** from `981.01 kB` to `188.87 kB` (an 80.7% reduction in that main chunk — not total application size or loading time) with zero >500 kB Vite warnings.

## 31. Automated Testing with `node --test`
- Zero extra test libraries needed — Node.js ships with `node:test` and `node:assert/strict`.
- `backend/tests/analytics.test.js` (8 tests): verifies exact nearest-rank percentile math, `parseTimeRange` retention flags, and API key generation/SHA-256 hashing/malformed rejection.
- `sdk/tests/sdk.test.js` (4 tests): verifies normalized paths & header omission, `captureError` secret redaction & default no-stack, unreachable collector resilience, and `maxQueueSize` bounded queue drop under backpressure.

## 32. Production Deployment Preparation (`backend/server.js`, `frontend/vercel.json`, `render.yaml`)
- `app.set('trust proxy', 1)` in production ensures `express-rate-limit` and HTTPS cookies behave properly behind Render/Railway reverse proxies.
- `validateEnv()` fails fast if `JWT_SECRET` (<32 chars), `MONGO_URI`, or `CLIENT_URL` is missing when `NODE_ENV=production`.
- Graceful `SIGTERM`/`SIGINT` shutdown stops the alert scheduler, closes Socket.IO, drains HTTP connections, and closes Mongoose cleanly.
- `COOKIE_SAME_SITE` supports `strict` (recommended same-site domains) or `none` (cross-domain HTTPS with `secure: true`).
- See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md), [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md), and [docs/INTERVIEW.md](./docs/INTERVIEW.md) for full details.

---

# Post-Phase 13 Audit & Final Targeted Improvements

## 33. Atomic Concurrent Error Deduplication (`IngestedErrorEvent`)
- Previously, checking `ErrorLog.lastRequestId` before incrementing `occurrences` had two subtle bugs: **non-consecutive retries** (R1 → R2 → delayed retry of R1) and **concurrent race conditions** (two simultaneous requests carrying R1 both reading before either writes).
- Fixed using a dedicated receipt collection (`backend/models/IngestedErrorEvent.js`) with:
  - A **unique compound index** `{ projectId: 1, dedupKey: 1 }` so MongoDB enforces atomicity (duplicate inserts throw `11000` and are skipped).
  - A **7-day TTL index** (`expireAfterSeconds: 604800`) aligned with `RequestEvent` so deduplication receipts never grow unboundedly.
  - Cascade deletion inside `deleteProject()`.

## 34. Session & Socket.IO Revocation (`tokenVersion` + `disconnectUserSockets`)
- Added `tokenVersion` on `User` and embedded `tv` inside JWTs so password changes invalidate prior tokens **even within the same second** (eliminating `iat` 1-second rounding races).
- Authenticated Socket.IO connections join a private `user:<id>` room and track JWT `exp`. Password changes call `disconnectUserSockets(user._id)` to immediately terminate open sockets, and expired sockets disconnect on timeout or next `project:join`.
- **Honest limitation:** Logout (`POST /api/auth/logout`) is stateless — it clears the browser cookie and calls `disconnectSocket()` on the client, so a previously copied JWT remains valid until expiration or a password change.

## 35. Express Router Prefix Bug Caught by Live E2E Testing
- When an error exits an Express mounted `Router` (`app.use('/api', apiRoutes)`) into app-level error middleware (`app.use(monitor.captureError)`), Express resets `req.baseUrl` to `""`, dropping `/api` from error paths (`/demo/error` instead of `/api/demo/error`).
- Fixed in `sdk/index.js` (`normalizePath`) by reconstructing the mount prefix from `originalUrl` segment count while keeping parameterized templates like `/api/products/:id` intact.

## 36. Frontend Reliability & Accessibility Improvements
- **`useDebounce` (`frontend/src/hooks/useDebounce.js`)**: 280ms debounce + `requestSeqRef` stale-response cancellation on `LiveRequests` and `Errors`.
- **`RetentionBanner` (`frontend/src/components/common/RetentionBanner.jsx`)**: Consistent `7-day` TTL notice across `Overview`, `LiveRequests`, `Endpoints`, `Performance`, `Database`, and `ServerHealth` when `30d` is selected; clears immediately on range change.
- **`AccessibleModal` & `ConfirmModal` (`frontend/src/components/modals/`)**: Portaled `role="dialog"` modals with `aria-modal`, `aria-labelledby`, initial focus, Tab/Shift+Tab focus trapping, `Escape` dismissal, focus restoration, loading states, and inline error display. Stores `onClose`/`closeOnEscape` in refs so inline parent callbacks never steal focus while typing.

## 37. Separated Tests & GitHub Actions CI
- **`backend/tests/analytics.test.js` (`npm test`, 10 tests)** and **`sdk/tests/sdk.test.js` (`npm test`, 9 tests)** run offline with zero Atlas dependency.
- **`backend/tests/integration.test.js` (`npm run test:integration`, 7 tests)** tests live MongoDB Atlas, cross-account isolation, API keys, concurrent error dedup, health latest-120 ordering, alert cooldown, Socket.IO auth/disconnect, and deployments.
- **`.github/workflows/ci.yml`** runs `npm ci`, backend unit tests, SDK unit tests, frontend build, and ShopAPI syntax checks on Node `22`.

## 38. Modular Folder Organization (`docs/FOLDER_STRUCTURE.md`)
- Organized `frontend/src/` into `layouts/DashboardLayout.jsx` (renamed from `Sidebar.jsx`), `components/{common,charts,dashboard,modals,navigation}/`, `pages/{public,auth,dashboard}/`, `hooks/`, `context/`, `services/`, `utils/`, and `data/`.
- Extracted `parseTimeRange` and `calculatePercentile` into `backend/utils/analytics.js` so services (`alertEvaluator.js`) and controllers (`deploymentController.js`, `monitoringController.js`) import from pure `utils/` instead of another controller.
- See [docs/FOLDER_STRUCTURE.md](./docs/FOLDER_STRUCTURE.md) for the complete map and beginner reading order.

---

# Frontend Design System, Light/Dark Mode & Accessibility Redesign

## 39. CSS-Variable Semantic Design Tokens & Anti-Flash Initialization (`ThemeContext.jsx`, `index.html`)
- Previously, the UI hardcoded **1,302** hex colors across components, making light mode impossible without rewriting components one by one.
- Now, `frontend/src/index.css` defines RGB channel variables (e.g., `--tp-bg`, `--tp-surface`, `--tp-text`, `--tp-primary`) for both `[data-theme="dark"]` and `[data-theme="light"]`, and `tailwind.config.js` maps semantic classes like `bg-surface` and `text-text` using `rgb(var(--tp-surface) / <alpha-value>)` so Tailwind opacity modifiers (`/10`, `/30`) keep working seamlessly.
- An inline blocking `<script>` in `frontend/index.html` reads `localStorage.getItem('tracepilot_theme')` (`light`, `dark`, or `system`) and sets `data-theme` before CSS/React mount, eliminating flash of the wrong theme (FOUC).
- Recharts SVG props (`CartesianGrid`, `XAxis`, `Legend`) read dynamic theme colors from `useTheme().chartColors`.

## 40. Command Palette (`Ctrl+K`), Toast System, Skeletons & ErrorBoundary
- **`CommandPalette.jsx`**: Replaced an unwired `globalSearch` topbar input with a keyboard-navigable `Ctrl+K` / `Cmd+K` dialog for jumping across all 13 dashboard views, switching active projects, changing time ranges, and changing themes.
- **`ErrorBoundary.jsx` & `ErrorState.jsx`**: Prevents uncaught React render errors from blanking the screen and adds explicit **Retry** buttons to failed API fetches.
- **`ToastContext.jsx` & `Skeleton.jsx`**: Centralizes auto-dismissed `aria-live="polite"` notifications with cleanup on unmount and provides geometry-matched loading skeletons.
- **`exportCsv.js`**: Adds formula-injection-safe client-side CSV downloads for currently loaded rows in Live Requests, Endpoints, Errors, and Database.
