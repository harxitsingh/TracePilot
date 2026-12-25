# TracePilot — 5-Minute Interview Demo Guide

Follow this sequence to demonstrate TracePilot smoothly during a placement or software engineering interview.

> **Demo Mode vs. Real Monitoring**: TracePilot has an isolated **ShopAPI Demo Mode** (`/demo`, powered by `frontend/src/data/mockData.js`) that never touches MongoDB or protected backend APIs. For real telemetry, log into a registered account and connect `examples/shop-api/`.

---

## Pre-Demo Setup (3 Terminals in PowerShell)
1. **Terminal 1 (TracePilot API `:5000`)**: `cd d:\2026\TracePilot\backend; npm run dev`
2. **Terminal 2 (TracePilot UI `:5173`)**: `cd d:\2026\TracePilot\frontend; npm run dev`
3. **Terminal 3 (ShopAPI `:5001`)**: Configure `examples/shop-api/.env` with a TracePilot API key and Atlas URI (`tracepilot_shop_example`), then `cd d:\2026\TracePilot\examples\shop-api; npm start`

---

## 5-Minute Walkthrough

| Time | Step | What to Show & Say |
| --- | --- | --- |
| **0:00–0:30** | Introduce TracePilot | Open `/` landing page. Explain: *"TracePilot monitors Node.js/Express apps end-to-end with a zero-dependency local SDK, real-time Socket.IO updates, and MongoDB aggregations — without storing request bodies or secrets."* |
| **0:30–1:00** | Create Project & API Key | Log in → **Projects** → create a project (e.g., `ShopAPI Live`) → **API Keys** → generate a key. Highlight the **one-time secret modal** and explain SHA-256 hash-only storage. |
| **1:00–1:45** | Connect ShopAPI | Open `http://localhost:5001` (ShopAPI control panel). Show the snippet in `examples/shop-api/server.js` where `monitor.monitorMongoose(mongoose)` is registered **before** models load. |
| **1:45–2:30** | Generate Traffic | Click **Normal Request**, **Slow Request**, **HTTP Error**, and **DB Error** (or run `node scripts/generateTraffic.js`). Keep TracePilot **Live Requests** open side-by-side to show real-time Socket.IO events arriving. |
| **2:30–3:15** | Analytics & Inspection | Show **Overview** (KPIs, P95, status chart), **Endpoints** (normalized `:id` routes), and click a row to open the **Request Details** drawer (`requestId` correlation). Show **Errors** tab with grouped occurrence count and secret redaction. |
| **3:15–3:45** | Health & Database | Open **Server Health** (explain *process-level* CPU/RSS/heap/event loop) and **Database** (explain *metadata-only* Mongoose hooks — no documents or query values stored). |
| **3:45–4:20** | Alerts & Deployments | Open **Alerts** (explain evaluation window, `minSamples`, and `cooldownMinutes`). Open **Deployments**, register a version marker, and explain equal before/after windows + correlation vs. causation. |
| **4:20–5:00** | Security & Architecture | Briefly summarize HTTP-only JWT cookies, server-derived `projectId` tenant isolation, 7-day TTL retention, `npm test` (12 automated tests), and honest limitations. |

---

## Fallback Plan (If Internet or MongoDB Atlas Fails)

1. Navigate directly to `http://localhost:5173/demo` (**Live Demo / ShopAPI Demo Mode**).
2. Explain honestly: *"Because Atlas isn't reachable right now, I'm showing the isolated client-side Demo Mode powered by `mockData.js`. It demonstrates the exact dashboard UI without making backend requests or mixing with real user data."*
3. Open `sdk/index.js`, `backend/controllers/ingestController.js`, and `docs/ARCHITECTURE.md` to walk through the real implementation, security decisions, and Mermaid diagrams.
4. Optionally run local offline automated tests:
   - `cd d:\2026\TracePilot\backend; npm test` (8 tests)
   - `cd d:\2026\TracePilot\sdk; npm test` (4 tests)
