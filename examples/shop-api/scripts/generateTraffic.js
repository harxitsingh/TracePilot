'use strict';

/**
 * Bounded traffic generator for the ShopAPI example app.
 *
 * Examples:
 *   node scripts/generateTraffic.js --mode=mixed --count=20 --delay=250 --concurrency=2
 *   node scripts/generateTraffic.js --mode=errors --count=8 --delay=200
 *   node scripts/generateTraffic.js --mode=slow --count=5 --delay=300
 *
 * Safety caps prevent uncontrolled or infinite traffic:
 *   - max total requests: 200
 *   - max concurrency: 5
 *   - min delay: 50ms
 *   - max execution duration: 60 seconds
 */

const BASE_URL = (process.env.SHOP_API_URL || 'http://localhost:5001').replace(/\/$/, '');

function parseArg(name, fallback) {
  const match = process.argv.find((a) => a.startsWith(`--${name}=`));
  return match ? match.split('=')[1] : fallback;
}

const mode = parseArg('mode', 'mixed');
const count = Math.min(200, Math.max(1, Number(parseArg('count', '20')) || 20));
const delayMs = Math.max(50, Number(parseArg('delay', '250')) || 250);
const concurrency = Math.min(5, Math.max(1, Number(parseArg('concurrency', '2')) || 2));
const MAX_DURATION_MS = 60 * 1000;

const pools = {
  normal: [
    { method: 'GET', path: '/api/products' },
    { method: 'GET', path: '/api/search?q=keyboard' },
    { method: 'GET', path: '/api/orders' },
    { method: 'POST', path: '/api/orders', body: { quantity: 1 } },
  ],
  slow: [{ method: 'GET', path: '/api/demo/slow?ms=600' }],
  errors: [
    { method: 'GET', path: '/api/demo/error' },
    { method: 'GET', path: '/api/demo/db-error' },
  ],
  mixed: [
    { method: 'GET', path: '/api/products' },
    { method: 'GET', path: '/api/search?q=mouse' },
    { method: 'POST', path: '/api/orders', body: { quantity: 2 } },
    { method: 'GET', path: '/api/demo/slow?ms=550' },
    { method: 'GET', path: '/api/demo/error' },
    { method: 'GET', path: '/api/demo/db-error' },
    { method: 'GET', path: '/api/health' },
  ],
};

const selectedPool = pools[mode] || pools.mixed;
let stopped = false;
let sent = 0;
let okCount = 0;
let errCount = 0;

process.on('SIGINT', () => {
  stopped = true;
  console.log('\nStop requested — finishing in-flight requests...');
});

async function runWorker(startTime) {
  while (!stopped && sent < count && Date.now() - startTime < MAX_DURATION_MS) {
    const idx = sent;
    sent += 1;
    const reqSpec = selectedPool[idx % selectedPool.length];
    const t0 = Date.now();
    try {
      const res = await fetch(`${BASE_URL}${reqSpec.path}`, {
        method: reqSpec.method,
        headers: reqSpec.body ? { 'Content-Type': 'application/json' } : {},
        body: reqSpec.body ? JSON.stringify(reqSpec.body) : undefined,
      });
      if (res.ok) okCount += 1;
      else errCount += 1;
      console.log(`[${idx + 1}/${count}] ${reqSpec.method} ${reqSpec.path} -> ${res.status} (${Date.now() - t0}ms)`);
    } catch (err) {
      errCount += 1;
      console.error(`[${idx + 1}/${count}] ${reqSpec.method} ${reqSpec.path} -> FAILED (${err.message})`);
    }
    if (!stopped && sent < count) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

async function main() {
  const startTime = Date.now();
  console.log(`Starting bounded traffic: mode=${mode}, count=${count}, delay=${delayMs}ms, concurrency=${concurrency}`);
  const workers = Array.from({ length: concurrency }, () => runWorker(startTime));
  await Promise.all(workers);
  console.log(`Done. sent=${sent} ok=${okCount} errors/non-2xx=${errCount} elapsed=${Date.now() - startTime}ms`);
}

main().catch((err) => {
  console.error('Traffic generator error:', err.message);
  process.exit(1);
});
