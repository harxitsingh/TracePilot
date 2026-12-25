# TracePilot Database Documentation

TracePilot uses **MongoDB Atlas** with database name **`tracepilot`**. The standalone example app (`examples/shop-api/`) uses a completely separate database named **`tracepilot_shop_example`**.

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ PROJECT : owns
  PROJECT ||--o{ API_KEY : has
  PROJECT ||--o{ REQUEST_EVENT : records
  PROJECT ||--o{ ERROR_LOG : groups
  PROJECT ||--o{ SERVER_METRIC : tracks
  PROJECT ||--o{ DB_METRIC : tracks
  PROJECT ||--o{ ALERT_RULE : defines
  ALERT_RULE ||--o{ ALERT_HISTORY : triggers
  PROJECT ||--o{ ALERT_HISTORY : logs
  PROJECT ||--o{ DEPLOYMENT : marks
```

---

## 2. Collections & Indexes (`tracepilot`)

| Collection | Key Fields | Indexes & Constraints | TTL Retention |
| --- | --- | --- | --- |
| **`users`** | `name`, `email` (lowercased), `password` (`select: false`, bcrypt), `passwordChangedAt`, `tokenVersion`, `timestamps` | Unique `email` | Permanent |
| **`projects`** | `ownerId` (ref `User`), `name`, `description`, `environment` (`development` \| `staging` \| `production`), `timestamps` | `ownerId`, `{ ownerId: 1, createdAt: -1 }` | Permanent |
| **`apikeys`** | `projectId` (ref `Project`), `name`, `keyHash` (`select: false`, SHA-256), `keyPrefix`, `status` (`active` \| `revoked`), `revokedAt`, `createdAt` | Unique `keyHash`, `projectId`, `status`, `{ projectId: 1, createdAt: -1 }` | Permanent |
| **`requestevents`** | `eventId`, `projectId`, `method`, `endpoint` (normalized), `statusCode`, `durationMs`, `environment`, `version`, `errorFingerprint`, `timestamp` | Unique `eventId`, `projectId`, `errorFingerprint`, `{ projectId: 1, timestamp: -1 }`, `{ projectId: 1, method: 1, endpoint: 1, timestamp: -1 }` | **7 days** on `timestamp` (`604800s`) |
| **`errorlogs`** | `projectId`, `fingerprint`, `errorType`, `message`, `stackTrace` (opt-in), `method`, `endpoint`, `statusCode`, `lastRequestId`, `occurrences`, `firstSeen`, `lastSeen`, `status` | Unique `{ projectId: 1, fingerprint: 1 }`, `projectId`, `status`, `{ projectId: 1, status: 1, lastSeen: -1 }` | **30 days** on `lastSeen` (`2592000s`) |
| **`ingestederrorevents`** | `projectId`, `dedupKey`, `createdAt` | Unique `{ projectId: 1, dedupKey: 1 }` | **7 days** on `createdAt` (`604800s`) |
| **`servermetrics`** | `eventId`, `projectId`, `cpuPercent`, `memoryRssMb`, `heapUsedMb`, `heapTotalMb`, `uptimeSec`, `eventLoopDelayMs`, `environment`, `version`, `timestamp` | Unique `eventId`, `projectId`, `{ projectId: 1, timestamp: -1 }` | **7 days** on `timestamp` (`604800s`) |
| **`dbmetrics`** | `eventId`, `projectId`, `modelName`, `operation`, `durationMs`, `success`, `requestId`, `timestamp` | Unique `eventId`, `projectId`, `{ projectId: 1, timestamp: -1 }`, `{ projectId: 1, modelName: 1, timestamp: -1 }` | **7 days** on `timestamp` (`604800s`) |
| **`alertrules`** | `projectId`, `name`, `type`, `threshold`, `windowMinutes`, `minSamples`, `cooldownMinutes`, `enabled`, `lastTriggeredAt`, `timestamps` | `projectId`, `enabled`, `{ projectId: 1, createdAt: -1 }` | Permanent |
| **`alerthistories`** | `projectId`, `ruleId` (ref `AlertRule`), `ruleName`, `type`, `observedValue`, `threshold`, `message`, `read`, `triggeredAt` | `projectId`, `ruleId`, `{ projectId: 1, triggeredAt: -1 }` | **30 days** on `triggeredAt` (`2592000s`) |
| **`deployments`** | `projectId`, `version`, `deployedAt`, `description`, `commitHash`, `windowMinutes`, `timestamps` | `projectId`, `{ projectId: 1, deployedAt: -1 }` | Permanent |

---

## 3. Separate Example Database (`tracepilot_shop_example`)

Used exclusively by `examples/shop-api/` so demo business data never mixes with TracePilot telemetry:
- **`products`**: `name`, `category`, `price`, `stock`, `timestamps`.
- **`orders`**: `productId` (ref `Product`), `quantity`, `totalPrice`, `status` (`pending` \| `confirmed` \| `shipped`), `timestamps`.

---

## 4. Data Isolation & Security Guarantees

- **Strict tenant ownership**: Every project-scoped query filters by `projectId` after verifying `Project.ownerId === req.user._id` (or deriving `projectId` from a verified API key hash on ingestion).
- **Hidden secrets**: `User.password` and `ApiKey.keyHash` both specify `select: false` so normal Mongoose queries never return them.
- **Idempotency**: Unique `eventId` indexes on `requestevents`, `servermetrics`, and `dbmetrics` prevent duplicate records when the SDK retries a batch.
- **Storage hygiene**: 7-day / 30-day TTL indexes let MongoDB automatically prune old telemetry, protecting Atlas Free Tier storage limits.
- **Zero payload storage**: Request/response bodies, headers, cookies, query strings, and monitored DB documents are never persisted.
