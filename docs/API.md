# TracePilot API Reference

All backend routes are mounted under `http://localhost:5000/api` in local development.

- **Auth cookie**: `tracepilot_token` (HTTP-only JWT cookie, `7d` expiry).
- **CSRF**: State-changing browser requests validate the `Origin` header against `CLIENT_URL` (skipped for `/api/ingest/*`).
- **Response shape**: `{ success: boolean, ... }`. Errors return `{ success: false, message }` (stack trace included only when `NODE_ENV=development`).

---

## Health

### `GET /api/health`
- **Auth**: Public
- **Response `200`**:
```json
{
  "success": true,
  "service": "TracePilot API",
  "status": "ok",
  "environment": "development",
  "timestamp": "2026-12-23T12:00:00.000Z"
}
```

---

## Authentication (`/api/auth`)

Rate limit on `register` and `login`: **25 requests / 15 min / IP**.

| Method | Endpoint | Auth | Body | Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` | `password >= 8` chars; returns `201` + sets cookie |
| `POST` | `/api/auth/login` | Public | `{ email, password, remember? }` | Generic `401` on invalid credentials; sets cookie |
| `POST` | `/api/auth/logout` | Public | — | Clears `tracepilot_token` cookie |
| `GET` | `/api/auth/me` | JWT Cookie | — | Returns `{ success, user }` |
| `PUT` | `/api/auth/profile` | JWT Cookie | `{ name }` | Updates name (2–80 chars) |
| `PUT` | `/api/auth/change-password` | JWT Cookie | `{ currentPassword, newPassword }` | Increments `tokenVersion`, sets `passwordChangedAt`, invalidates older JWTs, clears cookie |

---

## Projects & API Keys (`/api/projects`)

All routes require a valid JWT cookie (`protect`) and verify `ownerId === req.user._id`. API key mutations are rate-limited to **30 requests / 15 min / IP**.

| Method | Endpoint | Body / Params | Response / Notes |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | `{ name, description?, environment? }` | `environment`: `development` \| `staging` \| `production`. Returns `201`. |
| `GET` | `/api/projects` | — | Lists current user's projects with `activeKeyCount`. |
| `GET` | `/api/projects/:id` | `:id` (ObjectId) | Returns owned project (`400` invalid ID, `403` unowned, `404` missing). |
| `PUT` | `/api/projects/:id` | `{ name?, description?, environment? }` | Updates owned project. |
| `DELETE` | `/api/projects/:id` | — | Deletes project and cascades associated API keys / project records. |
| `POST` | `/api/projects/:id/keys` | `{ name }` | Generates `tp_live_<64 hex>`. Returns `secretKey` **once** + masked `apiKey`. |
| `GET` | `/api/projects/:id/keys` | — | Lists masked keys only (`keyHash` never returned). |
| `PATCH` | `/api/projects/:id/keys/:keyId/revoke` | — | Sets `status: 'revoked'` and `revokedAt`. |
| `POST` | `/api/projects/:id/keys/:keyId/regenerate` | — | Creates new key, revokes old key (rolls back new key if revoke fails). |

---

## Telemetry Ingestion (`/api/ingest`)

Rate limit: **120 batches / min / IP**. Request JSON body limit: **`250kb`**. Max batch size: **`100` events**.

### `POST /api/ingest/events`
- **Auth**: API key via `x-tracepilot-key: tp_live_...` header (or `Authorization: Bearer tp_live_...`).
- **Tenant isolation**: `projectId` is derived strictly from the verified API key hash. Client-supplied `projectId` is ignored.
- **Request Body**:
```json
{
  "events": [
    {
      "eventId": "req_uuid",
      "type": "request",
      "method": "GET",
      "endpoint": "/api/products/:id",
      "statusCode": 200,
      "durationMs": 24.5,
      "environment": "development",
      "version": "1.0.0",
      "timestamp": "2026-12-23T12:00:00.000Z"
    }
  ]
}
```
Supported `type` values: `request`, `error`, `health`, `db`.
- **Response `202`**: `{ success: true, accepted, breakdown: { requests, errors, health, db }, rejected }`.
- **Errors**: `400` (missing/empty/oversized batch), `401` (invalid or revoked key), `429` (rate limit).

---

## Monitoring, Errors, Health & Database (`/api/projects/:id`)

All routes require JWT cookie + verified project ownership. Common query param: `range=1h|24h|7d|30d` (default `24h`, except `/requests` defaults to `7d` and `/health` defaults to `1h`). When `30d` is passed, responses include `exceedsRetention: true` and `retentionDays: 7`.

| Method | Endpoint | Query / Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects/:id/overview` | `range` | KPIs, volume/latency/error series, status donut, slowest 5 endpoints, recent errors & requests. |
| `GET` | `/api/projects/:id/requests` | `page, limit, method, status, search, range` | Paginated request history (`limit <= 100`). |
| `GET` | `/api/projects/:id/requests/:requestId` | — | Single request detail + linked `ErrorLog` (if `errorFingerprint` exists). |
| `GET` | `/api/projects/:id/endpoints` | `range` | Grouped by `method + endpoint`: count, avg, P95, P99, errorRate, status. |
| `GET` | `/api/projects/:id/performance` | `range` | Summary (avg, P95, P99, peak throughput, RPM), trends, slowest requests (`>= 300ms`). |
| `GET` | `/api/projects/:id/errors` | `status=all\|unresolved\|resolved, search` | Up to 100 grouped errors sorted by `lastSeen`. |
| `PATCH` | `/api/projects/:id/errors/:errorId/status` | `{ status: 'resolved' \| 'unresolved' }` | Marks an error resolved or reopens it. |
| `GET` | `/api/projects/:id/health` | `range` | Up to 120 process-level health snapshots + `online`/`offline` (2 min heartbeat cutoff). |
| `GET` | `/api/projects/:id/database` | `range` | Metadata-only Mongoose op summary, per-model stats, trend, slowest 20 ops. |

---

## Alerts (`/api/projects/:id/alerts`)

| Method | Endpoint | Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects/:id/alerts` | — | Lists project alert rules. |
| `POST` | `/api/projects/:id/alerts` | `{ name, type, threshold, windowMinutes?, minSamples?, cooldownMinutes?, enabled? }` | `type`: `error_rate` \| `avg_latency` \| `p95_latency` \| `memory_mb` \| `missing_heartbeat`. |
| `PUT` | `/api/projects/:id/alerts/:ruleId` | Partial/full rule fields | Updates rule. |
| `PATCH` | `/api/projects/:id/alerts/:ruleId/toggle` | — | Toggles `enabled` flag. |
| `DELETE` | `/api/projects/:id/alerts/:ruleId` | — | Deletes rule and its associated `AlertHistory` records. |
| `GET` | `/api/projects/:id/alerts/history` | — | Returns triggered alert history. |
| `PATCH` | `/api/projects/:id/alerts/history/read` | — | Marks alerts as read. |

---

## Deployments (`/api/projects/:id/deployments`)

| Method | Endpoint | Body / Query | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects/:id/deployments` | — | Lists deployment markers newest first. |
| `POST` | `/api/projects/:id/deployments` | `{ version, deployedAt?, description?, commitHash?, windowMinutes? }` | Registers a deployment marker (`windowMinutes`: 5–1440, default 60). |
| `DELETE` | `/api/projects/:id/deployments/:deploymentId` | — | Deletes deployment marker. |
| `GET` | `/api/projects/:id/deployments/:deploymentId/compare` | `windowMinutes?` | Compares equal windows before/after `deployedAt`; returns `insufficientData` and non-causation `note`. |

---

## Socket.IO Events

Authenticated via HTTP-only `tracepilot_token` cookie on handshake.

- **Client → Server**:
  - `project:join` (`projectId`, ack callback) — verifies ownership, leaves prior `project:*` room, joins `project:<id>`.
  - `project:leave` (`projectId`)
- **Server → Client** (scoped to `project:<id>`):
  - `request:new`
  - `error:new`
  - `health:update`
  - `alert:triggered`
