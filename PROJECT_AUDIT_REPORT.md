# TracePilot — Final Project Audit & Verification Report

**Report Updated:** 2026-12-25 (Final Targeted Improvement Round)  
**Repository:** `d:\2026\TracePilot` (`https://github.com/harxitsingh/TracePilot`)  
**Audited Baseline Commit:** `29b9f13` (all changes remain uncommitted for review)  
**Environment:** Windows (`win32 x64`), Node.js `v24.12.0`, npm `11.6.2`  
**Status:** **Functional, Verified End-to-End, Resume-Ready (Deployment-Ready within student-project scope pending post-deploy cookie check & Atlas host IP rules).**

---

## 1. Project Overview & Current Architecture

TracePilot is an independent MERN-based **Application Performance Monitoring (APM)** platform for **Node.js and Express.js** applications:

```text
Monitored Express App (examples/shop-api :5001)
  ├── @tracepilot/express SDK (local file:../../sdk, 0 runtime deps)
  │     ├── process.hrtime.bigint() monotonic duration timing
  │     ├── AsyncLocalStorage requestId propagation
  │     ├── Router-mount-safe route normalization (preserves /api/.../:id on errors)
  │     ├── monitorMongoose(mongoose) metadata-only plugin (WeakSet guarded)
  │     ├── monitorEventLoopDelay + process CPU/RSS/heap/uptime heartbeat
  │     └── Bounded batch queue + AbortController timeout + retries + graceful shutdown
  └── Separate MongoDB database: tracepilot_shop_example

TracePilot Backend (backend/ :5000, ES Modules)
  ├── Security headers + exact-origin CORS + verifyOrigin CSRF guard
  ├── /api/health (public)
  ├── /api/auth/* (rate-limited register/login, HTTP-only JWT cookie, tokenVersion + passwordChangedAt)
  ├── /api/projects/* (ownership-enforced CRUD + SHA-256 API key lifecycle)
  ├── /api/ingest/events (rate-limited, SHA-256 + timingSafeEqual, server-derived projectId, atomic dedup)
  ├── /api/projects/:id/* (overview, requests, endpoints, performance, errors, health, database, alerts, deployments)
  ├── Socket.IO (JWT cookie handshake auth, user:<id> room, tokenExp timer, immediate password-change disconnect)
  └── Alert Evaluator (60s setInterval, .unref(), re-entrancy guarded)

MongoDB Atlas (db: tracepilot, TLSv1.3 authorized=true)
  ├── users (unique email, password select:false, passwordChangedAt, tokenVersion)
  ├── projects (ownerId index)
  ├── apikeys (unique keyHash select:false, status)
  ├── requestevents (unique eventId, 7d TTL)
  ├── errorlogs (unique projectId+fingerprint, 30d TTL)
  ├── ingestederrorevents (unique projectId+dedupKey, 7d TTL — atomic dedup receipts)
  ├── servermetrics (unique eventId, 7d TTL)
  ├── dbmetrics (unique eventId, 7d TTL)
  ├── alertrules (projectId, enabled)
  ├── alerthistories (projectId, ruleId, 30d TTL)
  └── deployments (projectId, deployedAt)

- **Post-Reorganization Note:** After the final audit round, `frontend/src/` was organized into `layouts/DashboardLayout.jsx` (renamed from `Sidebar.jsx`), `components/{common,charts,dashboard,modals,navigation}/`, `pages/{public,auth,dashboard}/`, and `utils/formatters.js`, while `parseTimeRange` and `calculatePercentile` moved to `backend/utils/analytics.js`. See [`docs/FOLDER_STRUCTURE.md`](./docs/FOLDER_STRUCTURE.md) for the full map. Post-reorganization checks passed (`vite build`: `190.70 kB` main chunk / `58.90 kB` gzip; `backend` unit `10/10`; `sdk` unit `9/9`; live Atlas integration `7/7` in `11.65s`; ShopAPI smoke `PASS`; `17/17` browser routes `PASS` with `focusKept: true`).

TracePilot Frontend (frontend/ :5173, React 18 + Vite + Tailwind + Recharts)
  ├── Eager landing page (/) + lazy-loaded auth & 13 dashboard routes
  ├── Isolated ShopAPI Demo Mode (/demo via sessionStorage, mockData.js)
  └── Shared UI utilities: useDebounce, RetentionBanner, AccessibleModal, ConfirmModal, formatters.js
```

---

## 2. Feature Verification Status Matrix

| Feature | Status | Evidence |
| --- | --- | --- |
| Landing Page (`/`), Auth & Docs UI | **Verified** | Browser audit + re-verification (`0` console errors, `0` overflow `360–1920px`). |
| Registration, Login, Logout, `/api/auth/me` | **Verified (Live Atlas)** | Integration tests + authenticated browser regression (`9/9 PASS`). |
| Password Change & Immediate JWT/Socket Revocation | **Verified (Live Atlas)** | `tokenVersion` rejects old JWT immediately; `disconnectUserSockets()` terminates active Socket.IO connection immediately; same-second re-login works. |
| Forgot / Reset Password | **Placeholder (Honest UI)** | Explicitly states email reset is unavailable without SMTP. |
| Project CRUD & Cross-Account `403` Isolation | **Verified (Live Atlas)** | Integration test verified User B receives `403` on all 11 User A endpoints. |
| API Keys (SHA-256, one-time secret, revoke, regenerate) | **Verified (Live Atlas + UI)** | One-time reveal, masked display, no hash/secret exposure, revoked key returns `401`. |
| Telemetry Ingestion & Spoofing Prevention | **Verified (Live Atlas)** | Rejects empty/oversized (>100)/invalid-key batches; ignores spoofed `projectId`; normalizes `:id`. |
| Atomic Error Deduplication (`IngestedErrorEvent`) | **Verified (Live Atlas)** | 3 concurrent duplicates + delayed non-consecutive retry counted as **exact** occurrences (`R1 + R2 = 2`); unique index + 7d TTL verified live in Atlas; count `0` after cleanup. |
| `ServerHealth` (newest 120 snapshots + dual-axis chart) | **Verified (Live Atlas + Build)** | Inserted 130 snapshots -> returned newest 120 (`status: 'online'`, latest `memoryRssMb`); dual `%` / `MB` Y-axis implemented & built cleanly. |
| `Database` (Mongoose metadata-only hooks) | **Verified (Live Atlas)** | `ShopAPI` E2E recorded `6` ops (`Product`, `Order`) including failed `CastError` (`failureRate: 16.67%`). |
| `Overview`, `LiveRequests`, `Endpoints`, `Performance` | **Verified (Live Atlas + Demo)** | `ShopAPI` E2E (`8` reqs, `avg=117.1ms`, `p95=465.45ms`, `errRate=25%`, slow request `465.45ms`) + Demo UI. |
| `Errors` Grouping, Redaction & Status Validation | **Verified (Live Atlas)** | `occurrences: 1`, `token=[REDACTED]`, `/api/demo/error` prefix preserved, invalid status returns `400`. |
| `Alerts` (5 types, minSamples, cooldown, validation) | **Verified (Live Atlas + UI)** | Integration test triggered once & suppressed duplicate via cooldown; negative threshold returns `400`; `ConfirmModal` delete verified in browser. |
| `Deployments` (equal-window comparison + non-causation note) | **Verified (Live Atlas + UI)** | Integration test verified `insufficientData` + non-causation note; `ConfirmModal` delete verified; chart X-axis overlap fixed. |
| `RetentionBanner`, `useDebounce`, `AccessibleModal` | **Verified (Live UI + Build)** | `30d` banner shown/cleared on `LiveRequests`; debounced search triggered `200 OK`; `Escape` dismissal & `role="dialog"` verified; `onClose` ref fix prevents focus loss while typing (rebuilt cleanly). |
| `ShopAPI` Example App (`examples/shop-api/`) | **Verified (Live Atlas)** | Separate DB `tracepilot_shop_example`, zero secret exposure, `NODE_ENV=production` returns `403` on `/api/demo/error`. |
| `@tracepilot/express` SDK (`sdk/`) | **Verified (`9/9` + Pack)** | All 9 `node --test` tests pass; `npm pack --dry-run` contains only 3 files (`5.3 kB`). |
| `Settings` Email/Slack Notification Toggles | **UI Preview Only** | Clearly labeled as local UI preview (no email/Slack transport). |
| GitHub Actions CI (`.github/workflows/ci.yml`) | **Created Locally (Not Run Remotely)** | Valid YAML, Node `22`, `npm ci` lockfiles verified for `backend`, `frontend`, `examples/shop-api`. |
| Hosted Deployment (Vercel + Render) | **Not Deployed / Not Tested** | Configs (`vercel.json`, `render.yaml`) prepared; no live deploy performed. |

---

## 3. Complete Summary of All Bugs Found & Fixed (24 Total)

### Round 1 — Full Audit (22 Fixes)
1. **P1** `monitoringController.js`: `getServerHealth()` sorted ascending `.limit(120)` (returned oldest 120 snapshots -> falsely `offline`). Fixed to descending latest-120 + `.reverse()`.
2. **P1** `sdk/index.js` + `ingestController.js`: Eliminated 2x error double-counting (`errorCaptured: true` + skip auto-error on duplicate requests).
3. **P1** `sdk/index.js`: Fixed falsy-zero bug where `maxRetries: 0` fell back to `2` (`785.4ms` → `3.2ms` fast fail).
4. **P1** `Charts.jsx` + `ServerHealth.jsx`: Fixed RSS Memory (`MB`) plotted with `%` units by adding dual Y-axis `isProcessMetrics` mode.
5. **P1** `Errors.jsx`: Removed `selectedId` from `loadErrors` deps (stopped redundant refetch & Socket re-subscribe on click).
6. **P2** `User.js`, `authController.js`, `authMiddleware.js`, `socket.js`: Added `tokenVersion` inside JWT to eliminate sub-second password-change invalidation races.
7. **P2** `server.js`: Added standard HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-DNS-Prefetch-Control`).
8. **P2** `alertController.js`: Tightened validation in `updateAlert` (returns `400` on invalid `name`/`type`/negative `threshold`).
9. **P2** `monitoringController.js`: `updateErrorStatus` strictly rejects invalid statuses with `400`.
10. **P2** `monitoringController.js`: Filtered `getOverview` `recentRequests`/`recentErrors` by selected `range`; exposed raw ISO `timestamp` on health timeline.
11. **P2** `deploymentController.js`: Guarded non-string `description`/`commitHash` in `createDeployment`.
12. **P2** `ingestController.js`: Fixed `insertDeduped` index lookup (`cleanDocs[w.index]?.eventId`), clamped extreme timestamps (>30d past / >10m future), returned accurate `processedErrors`.
13. **P2** `projectController.js`, `socket.js`: Enforced strict 24-hex ObjectId regex `/^[a-f0-9]{24}$/i`.
14. **P2** `alertEvaluator.js`: Added `isEvaluating` re-entrancy guard.
15. **P2** `sdk/index.js`: Added `WeakSet` duplicate `monitorMongoose()` guard and aborted `close` recording.
16. **P2** `LiveRequests.jsx`: Fixed Socket.IO `statusFilter`, ID search, StrictMode-safe `seenIdsRef` dedup, and drawer reset on project switch.
17. **P2** `AuthContext.jsx`: Called `disconnectSocket()` directly in `logout()` and `changePassword()`.
18. **P2** `examples/shop-api/public/app.js`: Added `escapeHtml()` around control panel table cells.
19. **P2** `Sidebar.jsx`, `index.css`: Added `z-50`, mobile width caps, `aria-expanded`, fixed 360px `"ShopAPI"` truncation, added mobile Time Range picker in sidebar drawer, `LIVE` badge for all users, faster 140ms fade-in.
20. **P2** `ApiKeys.jsx`: Portaled all 4 modals (`create`, `secret`, `revoke`, `regen`) to `document.body` at `z-[100]`.
21. **P2** `Charts.jsx`, `Errors.jsx`, `Projects.jsx`, `Home.jsx`, `Alerts.jsx`, `Deployments.jsx`: Fixed deployment chart X-axis overlap, single-line `Mark Resolved`, hardcoded `(ShopAPI)` subtitle, FAQ `aria-expanded`, and stale state on project switch.
22. **P2/P3** Docs & copy alignment (`mockData.js`, `Documentation.jsx`, `ApiKeys.jsx`, `Home.jsx`, `Footer.jsx`, `Settings.jsx`, `README.md`, `docs/API.md`, `docs/DATABASE.md`, `backend/utils/apiKey.js`).

- **Post-reorganization file path note:** In the bug table above, original paths (`Sidebar.jsx`, `Charts.jsx`, `AccessibleModal.jsx`, `pages/*.jsx`) reflect locations at the time each fix was applied; current paths are documented in [`docs/FOLDER_STRUCTURE.md`](./docs/FOLDER_STRUCTURE.md).

### Round 2 — Final Targeted Improvements & Bugs Found (2 Additional Fixes + Major Hardening)
23. **P1** `sdk/index.js` *(caught by live ShopAPI E2E!)*: Express resets `req.baseUrl` to `""` when an error exits a mounted `Router` (`app.use('/api', apiRoutes)`) into `app.use(monitor.captureError)`, causing `/api/demo/error` to be recorded as `/demo/error`. Fixed `normalizePath()` to reconstruct mount prefix from `originalUrl` segment count.
24. **P2** `AccessibleModal.jsx` *(caught during final code review!)*: Passing inline `onClose` arrows caused the modal `useEffect` to re-run on parent state updates (keystrokes), stealing focus back to the Close button. Fixed by storing `onClose`/`closeOnEscape` in refs so the effect runs only when `open` changes.
- **Architectural Hardening Completed:**
  - Replaced `lastRequestId` check with atomic persistent `IngestedErrorEvent` receipt collection (`{ projectId, dedupKey }` unique index + 7-day TTL + project-delete cascade).
  - Added Socket.IO `user:<id>` room, `tokenExp` expiry timer, and `disconnectUserSockets()` called on password change.
  - Added `backend/tests/integration.test.js` (`7/7` live Atlas tests) and `.github/workflows/ci.yml`.
  - Added `useDebounce` (+ stale-response sequence guard), `RetentionBanner` across all 6 monitoring views, `AccessibleModal` (focus trap, Escape, focus restoration, ARIA), and `ConfirmModal` across Alerts, Deployments, Projects, and API Keys.

---

## 4. Actual Test & Verification Results

| Check | Result | Actual Evidence |
| --- | --- | --- |
| MongoDB Atlas TLS Connectivity | **PASS** | `TLS OK: authorized=true proto=TLSv1.3` (`cluster0.3del61a.mongodb.net`). *(Earlier SSL alert 80 resolved on retry without modifying credentials or TLS.)* |
| Backend unit tests (`backend/ npm test`) | **PASS (`10/10`)** | `562.6ms` — percentiles, `parseTimeRange`, API key crypto/SHA-256, strict 24-hex `isValidObjectId`. |
| SDK unit tests (`sdk/ npm test`) | **PASS (`9/9`)** | `340.6ms` — normalization, router-prefix preservation, redaction, unreachable collector, `maxRetries: 0`, `errorCaptured: true`, `401` no-retry, `WeakSet` guard, bounded queue. |
| Live Atlas integration tests (`backend/ npm run test:integration`) | **PASS (`7/7`)** | `13.11s` — auth + headers + CSRF, 2-account `403` isolation, spoofing & atomic concurrent/non-consecutive error dedup (`occurrences: 2`), newest-120 health (`online`), alert cooldown, Socket.IO auth + password-change disconnect + revoke `401`, deployment equal-window compare/delete. |
| Live `ShopAPI` E2E integration | **PASS** | Isolated DB `tracepilot_shop_example`, zero secret exposure, `8` reqs (`avg=117.1ms`, `p95=465.45ms`, `errRate=25%`), slow req `465.45ms`, `/api/demo/error` `occurrences: 1` + `token=[REDACTED]`, `6` Mongoose ops (`16.67%` failure rate), `8` live Socket.IO events, prod mode `403`. |
| Authenticated browser regression (`:5173` + `:5000`) | **PASS (`9/9`)** | Register -> EmptyWorkspace -> `AccessibleModal` Escape -> Project/Alert/Deployment CRUD + `ConfirmModal` -> API key one-time modal (`Escape` disabled) + revoke -> `30d` `RetentionBanner` show/clear -> debounced search (`200 OK`) -> Logout + redirect guard; `0` console errors, `0` unexpected failed requests. |
| `IngestedErrorEvent` Atlas index check | **PASS** | Collection exists, `count: 0`, unique index `projectId_1_dedupKey_1`, TTL index `createdAt_1` (`expireAfterSeconds: 604800`). |
| Temporary test data cleanup | **PASS** | `Leftover temp users: 0`, `Leftover temp projects: 0`, disposable scratch scripts deleted. |
| Frontend production build (`frontend/ npm run build`) | **PASS** | `5.05s` — main chunk `190.65 kB` (`58.88 kB` gzip), `charts` `446.12 kB` (`118.28 kB` gzip), `react-vendor` `181.83 kB`, `0` >500 kB warnings. |
| `npm audit --audit-level=low` | **PASS** | `0` vulnerabilities across `backend/`, `frontend/`, and `examples/shop-api/`; `0` deps in `sdk/`. |
| SDK package inspection (`npm pack --dry-run`) | **PASS** | `3` files only (`README.md`, `index.js`, `package.json`), `5.3 kB` packed / `15.6 kB` unpacked. |
| ShopAPI JS syntax check | **PASS** | `6/6` JS files passed `node --check`. |
| Tracked & untracked secret scan | **PASS** | `0` tracked `.env` files, `0` hits across tracked files, `0` hits across all `8` untracked files. |
| GitHub Actions CI remote run | **NOT TESTED** | File created locally at `.github/workflows/ci.yml`; no push performed yet. |

---

## 5. Security, Performance & UI/UX Summary

- **Security:** Strong fundamentals (HTTP-only JWT cookies, `tokenVersion` + `passwordChangedAt`, `disconnectUserSockets()`, exact-origin CORS, `verifyOrigin` CSRF check, security headers, rate limits, SHA-256 + `timingSafeEqual` API keys, server-derived `projectId`, `escapeHtml()`). **Remaining honest limitations:** regex-based secret redaction is best-effort only; logout is stateless until JWT expiry or password change; cross-domain hosting (`vercel.app` + `onrender.com`) relies on `SameSite=None; Secure` cookies (same-site custom domains recommended).
- **Performance:** Code-split Vite bundle (`190.65 kB` main chunk, `58.88 kB` gzip), 280ms debounced search with stale-response cancellation, `Promise.all` parallel queries, compound & TTL indexes. **Measured local SDK overhead** (Node `v24.12.0`, `win32 x64`, 300 sequential localhost requests, stub collector — NOT production-scale): baseline `0.501ms` avg (`0.890ms` P95) vs SDK `0.853ms` avg (`1.385ms` P95) -> **`+0.351ms` avg overhead**.
- **UI/UX & Accessibility:** Polished dark theme preserved, zero horizontal overflow across `360/390/768/1280/1920px`, readable mobile topbar + drawer Time Range picker, `AccessibleModal` & `ConfirmModal` across all dialogs/destructive actions, `RetentionBanner` consistent across all 6 monitoring views.

---

## 6. Remaining Issues by Severity & Recommendations

- **P0 (Critical):** None.
- **P1 (High):** None in code.
- **P2 (Medium):** `$push: '$durationMs'` arrays for exact percentiles (adequate for student traffic, not high scale); stateless logout until token expiry/`tokenVersion` bump; regex redaction limits; cross-domain third-party cookie risk on separate free-tier domains.
- **P3 (Low):** `Request Details` drawer (`LiveRequests.jsx`) has `role="dialog"`, `aria-modal`, and `Escape`, but not full Tab focus trapping; `RetentionBanner` on `Endpoints` only renders after data loads (empty state replaces the view); minor intentional duplication of `sanitizeText`/`normalizePath` so SDK stays zero-dependency.

### Categorized Next Steps
- **A. Must fix before public deployment:**
  1. Ensure production hosting egress IPs are allowed in MongoDB Atlas Network Access.
  2. Test cross-origin login/WebSocket cookies post-deploy (especially Safari/Incognito) — prefer same-site custom domains (`COOKIE_SAME_SITE=strict`) if available.
  3. Push to GitHub to run `.github/workflows/ci.yml` remotely and verify green CI.
- **B. Useful but optional:**
  4. Replace `$push: '$durationMs'` with MongoDB `$percentile` / rollups if targeting high traffic.
  5. Add optional webhook/email transport to `alertEvaluator.js`.
  6. Add Tab focus trap inside `LiveRequests` Request Details drawer.
- **C. Unnecessary for current placement goals:**
  7. Microservices/Kafka/Redis rewrite, publishing `@tracepilot/express` publicly to npm, multi-org RBAC/billing, or rewriting working JS to TypeScript.

---

## 7. Updated Evidence-Based Project Ratings (Out of 10)

| Dimension | Rating | Reason |
| --- | --- | --- |
| Project uniqueness | **8.5 / 10** | Real APM platform with custom zero-dependency SDK. |
| Real-world usefulness | **7.5 / 10** | Practical for small Node/Express apps; lacks webhook delivery/OTel for org scale. |
| Frontend quality | **9.0 / 10** | Crisp dark UI, responsive `360–1920px`, debounced search, accessible focus-trapped modals, consistent banners. |
| Backend engineering | **8.5 / 10** | Clean REST + aggregations + atomic `IngestedErrorEvent` dedup + Socket revocation. |
| SDK quality | **9.0 / 10** | Zero deps, `hrtime.bigint()`, `AsyncLocalStorage`, router-prefix fix, `WeakSet` guard, `9/9` tests. |
| Security | **8.0 / 10** | `tokenVersion`, immediate socket disconnect, CSRF, headers, SHA-256 keys, server-derived tenant isolation (honest stateless logout & regex caveats). |
| Performance | **7.5 / 10** | Clean bundle splitting + `+0.351ms` local SDK overhead; `$push` percentiles limit huge scale. |
| Reliability | **8.5 / 10** | Live Atlas integration (`7/7`), ShopAPI E2E (`PASS`), and auth browser regression (`9/9`) all green. |
| Code quality | **8.5 / 10** | Modular, readable, minimal deps, well-scoped controllers and reusable UI hooks/components. |
| Documentation | **9.0 / 10** | Accurate docs aligned with actual SDK API, schemas, CI workflow, and verified evidence. |
| Deployment readiness | **7.5 / 10** | `vercel.json`, `render.yaml`, `trust proxy`, env validation, graceful shutdown; live host cookie check remains post-deploy. |
| Resume value | **9.0 / 10** | High engineering signal for B.Tech MERN/SWE interviews. |
| Interview explainability | **9.5 / 10** | Rich, genuine debugging stories (router prefix bug, atomic dedup race, `maxRetries: 0`, `tokenVersion`, newest-120 sort). |

---

## 8. Resume Readiness & Exact Local Commands

### Resume Bullets (Verified Only)
- **Built TracePilot, a full-stack MERN APM platform** with a custom zero-dependency Express SDK (`@tracepilot/express`) using `process.hrtime.bigint()`, `AsyncLocalStorage`, bounded batch queues, timeouts, and retries (`+0.351ms` avg overhead on a 300-request localhost stub benchmark) without storing sensitive payloads.
- **Engineered multi-tenant auth and idempotent ingestion** with HTTP-only JWT cookies, `tokenVersion` + immediate Socket.IO disconnect on password change, CSRF `Origin` checks, SHA-256 API keys (`crypto.randomBytes(32)` + `timingSafeEqual`), server-derived `projectId` isolation, atomic MongoDB deduplication (`IngestedErrorEvent` unique + 7d TTL), and 7d/30d TTL retention.
- **Delivered real-time observability analytics & accessible UI** using MongoDB aggregations (nearest-rank P95/P99 latency, RPM, error rates), authenticated Socket.IO rooms, SHA-256 error fingerprinting, cooldown-based alerts, equal-window deployment comparisons, debounced search, focus-trapped accessible modals, and lazy-loaded routes (`190.65 kB` main chunk, `58.88 kB` gzip).

### Exact Local Startup Commands (Windows PowerShell)
```powershell
# Terminal 1 — Backend (http://localhost:5000)
Set-Location "d:\2026\TracePilot\backend"; npm run dev

# Terminal 2 — Frontend (http://localhost:5173, or /demo for offline Demo Mode)
Set-Location "d:\2026\TracePilot\frontend"; npm run dev

# Terminal 3 — Optional ShopAPI Example (http://localhost:5001)
Set-Location "d:\2026\TracePilot\examples\shop-api"; npm start
```

### Automated Test Commands
```powershell
Set-Location "d:\2026\TracePilot\backend"; npm test
Set-Location "d:\2026\TracePilot\backend"; npm run test:integration   # Requires running server + Atlas
Set-Location "d:\2026\TracePilot\sdk"; npm test
Set-Location "d:\2026\TracePilot\frontend"; npm run build
```

### Suggested Final Git Commit Message
```text
fix: complete TracePilot audit fixes, atomic error dedup, live tests, CI and a11y
```
