# ShopAPI — Standalone TracePilot Example Application

A small, independent Express + Mongoose backend demonstrating the local **`@tracepilot/express`** SDK streaming real telemetry into TracePilot.

- Uses its own MongoDB database: **`tracepilot_shop_example`** (never writes business data into TracePilot's `tracepilot` telemetry DB).
- Secrets (`TRACEPILOT_API_KEY`, `MONGODB_URI`) stay strictly server-side inside `.env`.
- Simulation routes (`/api/demo/*`) are automatically disabled when `NODE_ENV=production`.

---

## 1. Install Dependencies (Windows PowerShell)

```powershell
cd d:\2026\TracePilot\examples\shop-api
npm install
```

*(Installs `@tracepilot/express` locally via `"file:../../sdk"` — not published to npm.)*

## 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Fill in:
- `MONGODB_URI`: your MongoDB Atlas connection string (dbName is enforced as `tracepilot_shop_example`).
- `TRACEPILOT_API_KEY`: generate a real key inside **TracePilot Dashboard → Projects → API Keys** and paste it here once.

## 3. Run All Three Servers (Three PowerShell Terminals)

**Terminal 1 — TracePilot Backend (`http://localhost:5000`)**
```powershell
cd d:\2026\TracePilot\backend
npm run dev
```

**Terminal 2 — TracePilot Frontend (`http://localhost:5173`)**
```powershell
cd d:\2026\TracePilot\frontend
npm run dev
```

**Terminal 3 — ShopAPI Example (`http://localhost:5001`)**
```powershell
cd d:\2026\TracePilot\examples\shop-api
npm start
```

Open **`http://localhost:5001`** for the ShopAPI Control Panel and **`http://localhost:5173`** for the TracePilot dashboard.

## 4. Generate Bounded Monitoring Traffic

```powershell
cd d:\2026\TracePilot\examples\shop-api
node scripts/generateTraffic.js --mode=mixed --count=20 --delay=250 --concurrency=2
node scripts/generateTraffic.js --mode=slow --count=6 --delay=300
node scripts/generateTraffic.js --mode=errors --count=8 --delay=200
```

Safety limits: max `200` requests, max concurrency `5`, min delay `50ms`, max runtime `60s`. Press `Ctrl+C` anytime to stop cleanly.

## 5. Alert & Deployment Demo Flow (Interviews)

1. **Alerts**: In TracePilot → **Alerts**, create a `High Server Error Rate` rule (e.g., threshold `10%`, window `5m`, min samples `5`). Run `--mode=errors` to trigger an alert in the notification bell.
2. **Deployments**:
   - Send baseline traffic (`--mode=normal --count=12`).
   - Register deployment marker **`v1.1.0`** in TracePilot → **Deployments**.
   - Send slow traffic (`--mode=slow --count=8`) to simulate a regression.
   - Open Before vs After comparison *(note: simulated latency change demonstrates correlation, not causal proof)*.
