# TracePilot — Interview Preparation Guide

Everything below matches the **actual implemented TracePilot codebase**. Do not memorize fabricated metrics — use the exact measured numbers where relevant.

---

## 1. Elevator Pitches

### 30-Second Introduction
"I built **TracePilot**, a MERN-based Application Performance Monitoring platform for Node.js and Express apps. Developers add a lightweight zero-dependency local Express SDK that measures request latency, errors, process health, and Mongoose query metadata, and sends batched events to a secure Express ingestion API backed by MongoDB Atlas. The React dashboard streams live requests via Socket.IO, computes P95/P99 latency with MongoDB aggregations, groups errors with SHA-256 fingerprints, evaluates alert rules, and compares deployments before and after release."

### 60-Second Explanation
"Most backend apps break quietly — slow endpoints, memory creep, or recurring 5xx errors go unnoticed until users complain. TracePilot solves that with three parts: (1) a zero-dependency local `@tracepilot/express` SDK that uses `process.hrtime.bigint()`, `AsyncLocalStorage`, bounded batch queues, timeouts, and retries so it never crashes the host app or stores sensitive payloads; (2) an Express + MongoDB Atlas backend with HTTP-only JWT cookie auth, SHA-256 hashed API keys, server-derived tenant isolation, 7-day TTL retention, Socket.IO project rooms, and a 60-second alert scheduler; and (3) a React + Vite + Recharts dashboard with route-level code splitting plus a separate `ShopAPI` demo mode. I also built a standalone monitored Express app (`examples/shop-api`) with its own database (`tracepilot_shop_example`)."

### 2-Minute Architecture Explanation
Walk through: **Request enters ShopAPI → SDK `hrtime.bigint()` + `AsyncLocalStorage(requestId)` → `monitorMongoose` metadata hook → `res.on('finish')` normalizes route & enqueues in bounded queue → batch POST to `/api/ingest/events` with `x-tracepilot-key` → server hashes key with SHA-256 & derives `projectId` → `insertMany(ordered: false)` deduped by `eventId` → emits `request:new` over cookie-authenticated Socket.IO room `project:<id>` → React dashboard updates live and computes aggregations/P95/P99/error grouping/alerts/deployment comparisons.**

---

## 2. Real Engineering Highlights & Actual Bugs Fixed

- **Mongoose plugin registration order**: In `examples/shop-api/server.js`, `monitor.monitorMongoose(mongoose)` initially ran *after* requiring `Product`, so DB ops weren't recorded. Fixed by registering the plugin **before** model compilation and documented this in `sdk/README.md`.
- **Mongoose 9 async `pre('save')` hook**: Removed deprecated `next()` callback in `backend/models/User.js` for Mongoose 9 compatibility.
- **Regex secret redaction gap**: Strengthened `sanitizeText()` in both `sdk/index.js` and `backend/controllers/ingestController.js` after tests revealed `token=secret_abc_999` wasn't redacted.
- **Duplicate TTL index warning**: Removed redundant `index: true` on `ErrorLog.lastSeen` because the TTL index already indexes `lastSeen`.
- **Request Details drawer stacking**: Sticky topbar overlapped the drawer; fixed using `createPortal(..., document.body)` at `z-[100]` with `Escape` key dismissal.
- **Retention banner stale state**: Gated the 30-day notice on `data.exceedsRetention && timeRange === '30d'` using `data.range`.
- **Bundle splitting (measured)**: Lazy-loaded dashboard/auth routes and split vendor chunks in `frontend/vite.config.js`, reducing the **main JavaScript chunk** from `981.01 kB` (`268.14 kB` gzip) to `188.87 kB` (`59.33 kB` gzip) — an **80.7%** reduction in the main chunk (not total application size or load time), with zero >500 kB Vite warnings.
- **Bounded local SDK benchmark (measured on Node `v24.12.0`, 500 sequential localhost requests, stub collector — not a production-scale benchmark)**: Baseline `0.456ms` avg (`0.703ms` P95) vs. with SDK `0.822ms` avg (`1.164ms` P95) — `+0.366ms` avg overhead.

---

## 3. Limitations & Future Scaling Improvements

- Regex-based sanitization cannot guarantee removal of every arbitrary secret in free-form error text.
- Nearest-rank percentiles pull `durations` into an array per aggregation bucket — fine for student/small traffic, but high scale should use approximate histograms (e.g., t-digest/HdrHistogram) or pre-aggregated rollups.
- Single-instance `setInterval` alert scheduler pauses if a free hosting tier sleeps and duplicates if horizontally scaled without distributed locking.
- Cross-domain hosting (`*.vercel.app` + `*.onrender.com`) relies on `SameSite=None` third-party cookies; same-site custom domains are preferred.
- SDK is local (`sdk/`) and not published to npm; supports Express + Mongoose only.

---

## 4. 52 Interview Questions & Answers

### JavaScript (5)
1. **Why use `process.hrtime.bigint()` over `Date.now()`?** `Date.now()` is wall-clock time and can jump backwards during NTP sync; `hrtime.bigint()` is monotonic with nanosecond precision.
2. **What is a closure and where does TracePilot use it?** A function retaining access to its lexical scope — `createTracePilot()` keeps `queue`, `flushing`, and `stopped` private via closures.
3. **Why use `try/catch` around `JSON.parse` and monitoring hooks?** Monitoring must never throw unhandled exceptions that crash the host Express app.
4. **Difference between `Promise.all` and sequential `await`?** `Promise.all` runs independent queries in parallel (used in `getOverview`, `getPerformance`, `getDatabaseStats`, `compareDeployment`) to cut total wait time.
5. **What does `.unref()` on a timer do?** Tells Node.js not to keep the event loop alive solely for that background timer, enabling clean process shutdown.

### React (6)
6. **Why use Context API (`AuthContext`) instead of Redux?** State is small (user, projects, selected project, time range), so Context API avoids extra dependencies and keeps code easy to explain.
7. **How does route-level code splitting work in `App.jsx`?** `React.lazy()` dynamically imports page chunks on demand, wrapped in `<Suspense fallback={<PageLoader />}>`.
8. **Why clean up intervals and Socket.IO listeners in `useEffect`?** Leaving listeners active causes memory leaks, duplicate handlers, and stale updates after unmount or project switches.
9. **Why use `createPortal` for the Request Details drawer?** Rendering directly under `document.body` escapes parent stacking contexts so the sticky topbar can never overlap it.
10. **How does TracePilot prevent fake data from showing to real users?** `AuthContext` separates real authenticated sessions from `ShopAPI` Demo Mode; real pages render honest empty states when `hasData` is false.
11. **Why set `manualChunks` in `vite.config.js`?** Separating `react-vendor`, `charts` (Recharts), and `icons` lets browsers cache heavy libraries independently and clears the 500 kB chunk warning.

### Node.js & Express (6)
12. **How does Express middleware order matter?** Middleware runs top-to-bottom: `json` → `cookieParser` → `cors` → `verifyOrigin` → routes → `notFound` → `errorHandler` (4 args).
13. **Why is `express.json({ limit: '250kb' })` set?** Allows batched SDK payloads while protecting memory from oversized request bodies.
14. **How does `monitor` avoid slowing down Express responses?** It hooks `res.on('finish')` and only pushes a lightweight object to an in-memory queue; network flushing runs asynchronously.
15. **What is `AsyncLocalStorage` and how do you use it?** Node's async context propagation (`node:async_hooks`). `middleware` stores `{ requestId }` so `monitorMongoose` links DB ops to the exact HTTP request without passing `req` into models.
16. **Why does `examples/shop-api` register `monitorMongoose` before requiring models?** `mongoose.plugin()` only applies to schemas compiled *after* registration.
17. **What does `app.set('trust proxy', 1)` do in production?** Tells Express to read client IP and HTTPS protocol from the first reverse proxy header (Render/Railway), fixing rate limits and `Secure` cookies.

### MongoDB & Mongoose (7)
18. **Why use MongoDB aggregation pipelines instead of fetching all docs to Node?** `$match`, `$group`, and `$sort` execute inside MongoDB, avoiding transferring huge raw datasets over the network.
19. **What is a TTL index?** A single-field Date index with `expireAfterSeconds` — MongoDB's background thread auto-deletes expired docs (7 days for requests/health/DB metrics, 30 days for errors/alert history).
20. **Why set `select: false` on `User.password` and `ApiKey.keyHash`?** Guarantees sensitive hashes are excluded from normal Mongoose queries unless explicitly requested with `.select('+password')`.
21. **How does `insertMany(docs, { ordered: false })` help ingestion?** If one retried event hits a duplicate `eventId` (`11000`), MongoDB still inserts the remaining unique events in the batch.
22. **Difference between `ValidationError` and MongoDB duplicate key `11000`?** `ValidationError` runs client-side in Mongoose before hitting MongoDB; `11000` is returned by MongoDB's unique index on insert.
23. **Why keep `tracepilot_shop_example` separate from `tracepilot`?** Prevents demo e-commerce business documents from polluting TracePilot's APM telemetry database.
24. **Why compound index `{ projectId: 1, timestamp: -1 }`?** Almost every dashboard query filters by `projectId` and sorts newest-first, matching the equality-then-sort index rule.

### REST APIs & Auth (6)
25. **Why HTTP-only cookies instead of `localStorage` for JWTs?** JavaScript cannot read HTTP-only cookies, greatly reducing token theft risk if an XSS bug occurs.
26. **Authentication vs. Authorization?** Authentication verifies *who* you are (`protect` middleware verifies JWT); authorization verifies *what* you can access (`Project.ownerId === req.user._id`).
27. **Why store `passwordChangedAt` on `User`?** Comparing `decoded.iat < passwordChangedAt` immediately invalidates old JWTs after a password change without maintaining a token blacklist.
28. **Why return a generic `"Invalid email or password"` error on login?** Prevents account enumeration (attackers cannot tell whether an email is registered).
29. **How does `verifyOrigin` protect against CSRF?** On state-changing requests (`POST/PUT/PATCH/DELETE`), verifies the browser's `Origin` header matches `CLIENT_URL` (skipped for API-key `/api/ingest/*`).
30. **Why validate `ObjectId` before querying?** Invalid IDs return clean `400` responses instead of throwing uncaught `CastError`s.

### API Keys & Crypto (5)
31. **API keys vs. JWT tokens?** JWTs identify human users in short-lived browser sessions; API keys identify server-to-server apps calling `/api/ingest/events` and are revocable without changing user passwords.
32. **Why `crypto.randomBytes(32)`?** Produces 256 bits of cryptographically strong entropy, unlike `Math.random()`.
33. **Why hash API keys with SHA-256 instead of bcrypt?** API keys already have 256 bits of random entropy (not human-guessable passwords), so fast SHA-256 verification on every ingestion batch is secure and low-overhead.
34. **Why use `crypto.timingSafeEqual`?** Prevents timing side-channel leaks when comparing key hashes.
35. **Why show `rawKey` only once?** Storing only the hash makes recovery impossible — if leaked later, users revoke/regenerate rather than reusing a readable secret.

### Socket.IO (4)
36. **How is Socket.IO authenticated?** `initSocketIO` parses the HTTP-only `tracepilot_token` cookie on the WebSocket handshake, verifies JWT, and checks `passwordChangedAt`.
37. **How do rooms isolate projects?** Each project uses room `project:<id>`. `project:join` checks DB ownership, leaves any previous `project:*` room, and only then joins the new room.
38. **Why does `socket.js` strip `/api` from `VITE_API_BASE_URL`?** REST API lives at `/api`, while Socket.IO connects to the server root origin.
39. **Why keep `transports: ['websocket', 'polling']`?** Starts cleanly with WebSockets when supported and falls back to HTTP long-polling behind restrictive proxies.

### SDK Design & Monitoring (5)
40. **How does route normalization prevent high-cardinality explosion?** Replaces 24-hex ObjectIds (`:id`), UUIDs (`:uuid`), numeric segments (`/:id`), and strips query strings so `/api/orders/1` and `/api/orders/2` group together.
41. **Why cap the SDK queue with `maxQueueSize`?** If the collector is down, an unbounded array would cause an out-of-memory crash in the host app; dropping oldest events bounds memory.
42. **Why skip retries on HTTP `4xx` ingestion responses?** `401` (revoked key) or `400` (bad batch) won't succeed on retry — only network errors and `5xx` should retry with backoff.
43. **How are P95 and P99 calculated?** Nearest-rank method: sort durations ascending, pick index `ceil((p / 100) * n) - 1`. P95 highlights slow tail requests that averages hide.
44. **Process-level vs. machine-level health metrics?** `process.cpuUsage()` and `process.memoryUsage()` measure only the monitored Node.js process, not total host OS CPU/RAM.

### Errors, Alerts, Deployments & Security (8)
45. **How does error fingerprinting group errors?** Deterministic SHA-256 of `projectId | errorType | method | endpoint | normalizedMessage` (digits replaced with `#`), upserted with `$inc: { occurrences: 1 }`.
46. **Why is `captureStack` off by default?** Stack traces can leak internal paths or sensitive data; developers explicitly opt in if needed.
47. **Why do alert rules need `minSamples` and `cooldownMinutes`?** `minSamples` prevents 1 failed request out of 1 from firing a 100% error alert; `cooldownMinutes` prevents notification spam.
48. **Why say deployment comparisons show correlation, not causation?** Traffic mix, database load, or upstream outages can shift metrics at the same time as a deployment.
49. **Why derive `projectId` strictly from the verified API key?** Prevents a compromised client from spoofing `req.body.projectId` to poison another user's dashboard.
50. **What happens if the TracePilot backend goes offline?** The SDK times out via `AbortController`, retries up to `maxRetries`, invokes `onError`, drops excess events past `maxQueueSize`, and never crashes the host app.
51. **Why test `backend/` and `sdk/` with `node --test`?** Node.js includes a native test runner and `node:assert/strict` — zero extra test dependencies needed.
52. **Why `SameSite=None` + `Secure` for cross-origin deployment?** Browsers refuse to send cookies across different domains (Vercel → Render) unless `SameSite=None` and HTTPS `Secure` are both set; same-site custom domains are better when available.
