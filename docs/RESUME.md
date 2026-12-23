# TracePilot — Resume & Profile Copy

All descriptions below reflect **only implemented and verified features**. No fabricated user counts, revenue, enterprise adoption, or production benchmarks are included.

---

## Project Title
**TracePilot — Application Performance Monitoring (APM) Platform for Node.js & Express**

## Short Description
Full-stack MERN observability platform with a custom zero-dependency Express monitoring SDK, secure API-key telemetry ingestion, real-time Socket.IO streaming, MongoDB aggregation analytics, error fingerprinting, process health tracking, Mongoose metadata monitoring, scheduled alerts, and deployment comparisons.

## Technology Stack
React.js, Vite, Tailwind CSS, Recharts, Axios, Socket.IO, Node.js, Express.js, MongoDB Atlas, Mongoose, JWT (HTTP-only cookies), bcryptjs, Native Node.js `crypto` & `perf_hooks`, `AsyncLocalStorage`, `node:test`.

---

## 3 ATS-Friendly Resume Bullet Points

- **Built a full-stack MERN APM platform (TracePilot)** featuring a custom zero-dependency Express middleware SDK (`@tracepilot/express`) using `process.hrtime.bigint()`, `AsyncLocalStorage`, bounded batch queues, timeouts, and retries to capture latency, route patterns, process health, and Mongoose metadata without storing sensitive payloads or crashing host apps.
- **Engineered secure multi-tenant ingestion and auth** with HTTP-only JWT cookies, bcrypt password hashing, `passwordChangedAt` session invalidation, CSRF origin checks, rate limiting, SHA-256 hashed API keys (`crypto.randomBytes(32)` + `timingSafeEqual`), server-derived `projectId` isolation, and 7-day/30-day MongoDB TTL indexes.
- **Implemented real-time observability analytics** using MongoDB aggregation pipelines (exact nearest-rank P95/P99 latency, RPM, endpoint error rates), authenticated Socket.IO project rooms, SHA-256 error fingerprinting, scheduled cooldown-based alert rules, before/after deployment comparisons, and route-level React lazy loading (main JavaScript chunk reduced from `981.01 kB` to `188.87 kB`, `80.7%` smaller main chunk).

---

## Concise Resume Version (2 Lines)
Built **TracePilot**, a MERN APM platform with a custom zero-dependency Express SDK, SHA-256 API-key ingestion, HTTP-only JWT auth, authenticated Socket.IO live streams, MongoDB P95/P99 aggregations, error fingerprinting, Mongoose metadata hooks, scheduled alerts, and deployment comparisons.

---

## LinkedIn Project Description
TracePilot is an independent Application Performance Monitoring (APM) platform built for Node.js and Express.js applications using the MERN stack and a custom local Express SDK (`@tracepilot/express`).

Key engineering highlights:
- Real-time request monitoring via authenticated Socket.IO project rooms
- Custom SDK with monotonic timing (`hrtime.bigint`), bounded queues, timeouts, retries, and graceful shutdown
- Privacy-by-design: never stores request/response bodies, headers, cookies, query strings, or DB documents
- MongoDB Atlas aggregations for P95/P99 latency, endpoint stats, and 7-day TTL retention
- Deterministic SHA-256 error fingerprinting and auto-grouped 5xx tracking
- Process-level CPU/memory/event-loop health and Mongoose operation metadata monitoring
- Cooldown-aware alert evaluation and honest before/after deployment comparisons
- Standalone `ShopAPI` Express demo application and isolated client-side Demo Mode

*(Local SDK package — not published to npm.)*

---

## GitHub Repository Description
MERN-based Application Performance Monitoring (APM) platform for Node.js & Express with a custom zero-dependency SDK, real-time Socket.IO streaming, error fingerprinting, Mongoose metadata monitoring, alerts, and deployment comparisons.
