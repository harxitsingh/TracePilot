# TracePilot Source Code Walkthrough

Read TracePilot's code in this order to understand the full system quickly before an interview.

---

## Learning Order

| # | File | Purpose | Key Functions / Concepts |
| --- | --- | --- | --- |
| 1 | `sdk/index.js` | Local Express monitoring SDK (`@tracepilot/express`) | `createTracePilot`, `normalizePath`, `sanitizeText`, `enqueue`, `sendBatch`, `captureError`, `monitorMongoose`, `collectHealthSample`, `shutdown` |
| 2 | `examples/shop-api/server.js` | Standalone monitored Express app | Registers `monitor.monitorMongoose(mongoose)` **before** requiring models, uses separate DB `tracepilot_shop_example`, wires `captureError` & graceful shutdown |
| 3 | `backend/server.js` | Express + Socket.IO entry point | `validateEnv`, CORS + `verifyOrigin`, `/api/health`, route mounting, `startServer`, `registerShutdownHandlers` |
| 4 | `backend/config/db.js` | MongoDB Atlas connection | `connectDB` using Mongoose `MONGO_URI` |
| 5 | `backend/models/User.js` | User schema + bcrypt hashing | `pre('save')`, `comparePassword`, `toSafeObject` (`select: false` on password) |
| 6 | `backend/controllers/authController.js` | Auth API handlers | `getCookieOptions`, `register`, `login`, `logout`, `updateProfile`, `changePassword` (`passwordChangedAt`) |
| 7 | `backend/middleware/authMiddleware.js` | Auth + CSRF guards | `protect` (verifies HTTP-only JWT cookie), `verifyOrigin` |
| 8 | `backend/utils/apiKey.js` | Secure API key crypto | `generateRawApiKey` (`randomBytes(32)`), `hashApiKey` (SHA-256), `verifyApiKey` (`timingSafeEqual`) |
| 9 | `backend/controllers/projectController.js` | Project CRUD + tenant guard | `findOwnedProject`, `isValidObjectId`, cascade delete |
| 10 | `backend/controllers/ingestController.js` | Batch telemetry ingestion | `ingestEvents`, `computeErrorFingerprint`, `insertDeduped`, `emitToProject` |
| 11 | `backend/utils/analytics.js` & `backend/controllers/monitoringController.js` | Pure analytics helpers & MongoDB aggregations | `parseTimeRange`, `calculatePercentile`, `getOverview`, `getRequests`, `getRequestDetail`, `getEndpoints`, `getPerformance`, `getErrors`, `getServerHealth`, `getDatabaseStats` |
| 12 | `backend/services/socket.js` | Authenticated WebSocket streaming | `initSocketIO`, `parseCookies`, `project:join` ownership check, `emitToProject`, `disconnectUserSockets` |
| 13 | `backend/services/alertEvaluator.js` | Scheduled alert engine | `evaluateSingleRule`, `runAlertEvaluationPass`, `startAlertScheduler` (`.unref()`), `stopAlertScheduler` |
| 14 | `backend/controllers/deploymentController.js` | Before/after release comparisons | `computeWindowStats`, `compareDeployment` |
| 15 | `frontend/src/App.jsx` & `frontend/src/layouts/DashboardLayout.jsx` | Route-level code splitting & dashboard shell | `React.lazy`, `Suspense`, protected routes, `/demo` isolation, sidebar/topbar `<Outlet />` |
| 16 | `frontend/src/context/AuthContext.jsx` | Session + project state | Real user auth vs isolated `ShopAPI` Demo Mode, project switcher |
| 17 | `frontend/src/services/api.js` & `socket.js` | Backend communication | Axios `withCredentials: true`, `ECONNABORTED` handling, Socket.IO reconnect |
| 18 | `frontend/src/components/modals/AccessibleModal.jsx` & `ConfirmModal.jsx` | Accessible dialogs | Focus trapping, `Escape` dismissal, focus restoration, destructive confirmations |
| 19 | `frontend/src/hooks/useDebounce.js` & `frontend/src/utils/formatters.js` | Shared frontend helpers | Search debouncing (`280ms`), shared date/time/uptime formatters |

---

## Tracing One Real Request End-to-End

Follow `GET http://localhost:5001/api/products/507f1f77bcf86cd799439011` inside **ShopAPI**:

1. **SDK entry (`sdk/index.js`)**: `middleware(req, res, next)` captures `startNs = process.hrtime.bigint()`, creates `requestId = "req_<uuid>"`, and calls `requestContext.run({ requestId }, () => next())`.
2. **Mongoose query (`examples/shop-api/routes/apiRoutes.js` → `sdk/index.js`)**: `Product.findById(id)` triggers `monitorMongoose` `pre`/`post` hooks. It reads `requestId` from `AsyncLocalStorage` and queues a `type: 'db'` event with only `{ modelName: 'Product', operation: 'findOne', durationMs, success, requestId }` — no document data.
3. **Response finishes**: `res.on('finish')` computes `durationMs`, normalizes the route to `/api/products/:id`, and queues a `type: 'request'` event.
4. **Batch flush**: When the queue reaches `batchSize` (or every `flushIntervalMs`), `sendBatch()` sends `POST http://localhost:5000/api/ingest/events` with `x-tracepilot-key`.
5. **Ingestion (`backend/controllers/ingestController.js`)**: `verifyApiKey()` hashes the key with SHA-256 and looks up the active `ApiKey`. `projectId` comes strictly from MongoDB. Events are deduped by `eventId` and inserted into `requestevents` and `dbmetrics` (7-day TTL).
6. **Real-time push (`backend/services/socket.js`)**: `emitToProject(projectId, 'request:new', ...)` pushes the request only to authenticated owners inside `project:<id>`.
7. **Dashboard UI (`frontend/src/pages/dashboard/LiveRequests.jsx` & `Overview.jsx`)**: Socket.IO listener appends the new row live while charts reflect MongoDB aggregations. Clicking a row fetches `GET /api/projects/:id/requests/:requestId` and opens the portal-rendered Request Details drawer.
