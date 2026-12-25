'use strict';

const statusPill = document.getElementById('status-pill');
const resultsBody = document.getElementById('results-body');
const searchInput = document.getElementById('search-input');
const startBtn = document.getElementById('btn-start-traffic');
const stopBtn = document.getElementById('btn-stop-traffic');
const progressEl = document.getElementById('traffic-progress');
const clearBtn = document.getElementById('btn-clear-log');

let stopRequested = false;
let results = [];

async function checkStatus() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (res.ok && data.status === 'ok') {
      statusPill.textContent = `Connected · v${data.version} · DB: ${data.dbConnected ? 'OK' : 'DOWN'}`;
      statusPill.className = 'status-pill online';
    } else {
      throw new Error('Unhealthy');
    }
  } catch {
    statusPill.textContent = 'ShopAPI Offline';
    statusPill.className = 'status-pill offline';
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderResults() {
  if (results.length === 0) {
    resultsBody.innerHTML = '<tr class="empty-row"><td colspan="6">Click any button above to send real requests.</td></tr>';
    return;
  }

  resultsBody.innerHTML = results
    .map((r) => {
      const cls = r.status >= 500 ? 'code-err' : r.status >= 400 ? 'code-warn' : 'code-ok';
      return `<tr>
        <td class="mono muted">${escapeHtml(r.time)}</td>
        <td>${escapeHtml(r.label)}</td>
        <td class="mono">${escapeHtml(r.method)}</td>
        <td class="mono">${escapeHtml(r.path)}</td>
        <td class="mono ${cls}">${escapeHtml(r.status)}</td>
        <td class="mono">${escapeHtml(r.durationMs)}ms</td>
      </tr>`;
    })
    .join('');
}

async function runAction(action) {
  const q = encodeURIComponent(searchInput.value.trim() || 'keyboard');
  const map = {
    products: { label: 'Fetch Products', method: 'GET', path: '/api/products' },
    order: { label: 'Create Order', method: 'POST', path: '/api/orders', body: { quantity: 1 } },
    search: { label: 'Search Products', method: 'GET', path: `/api/search?q=${q}` },
    normal: { label: 'Normal Request', method: 'GET', path: '/api/health' },
    slow: { label: 'Slow Request', method: 'GET', path: '/api/demo/slow?ms=600' },
    error: { label: 'HTTP 500 Error', method: 'GET', path: '/api/demo/error' },
    'db-error': { label: 'DB Error', method: 'GET', path: '/api/demo/db-error' },
  };
  const spec = map[action];
  if (!spec) return;

  const start = performance.now();
  let status = 0;
  try {
    const res = await fetch(spec.path, {
      method: spec.method,
      headers: spec.body ? { 'Content-Type': 'application/json' } : {},
      body: spec.body ? JSON.stringify(spec.body) : undefined,
    });
    status = res.status;
  } catch {
    status = 0;
  }
  const durationMs = Math.round(performance.now() - start);

  results.unshift({
    time: new Date().toTimeString().slice(0, 8),
    label: spec.label,
    method: spec.method,
    path: spec.path,
    status,
    durationMs,
  });
  results = results.slice(0, 30);
  renderResults();
}

document.querySelectorAll('[data-action]').forEach((btn) => {
  btn.addEventListener('click', () => runAction(btn.dataset.action));
});

clearBtn.addEventListener('click', () => {
  results = [];
  renderResults();
});

startBtn.addEventListener('click', async () => {
  stopRequested = false;
  const mode = document.getElementById('traffic-mode').value;
  const count = Math.min(40, Math.max(1, Number(document.getElementById('traffic-count').value) || 12));
  const delay = Math.min(2000, Math.max(100, Number(document.getElementById('traffic-delay').value) || 300));

  const pools = {
    normal: ['products', 'search', 'normal', 'order'],
    slow: ['slow'],
    errors: ['error', 'db-error'],
    mixed: ['products', 'search', 'products', 'order', 'slow', 'error', 'db-error', 'normal'],
  };
  const actions = pools[mode] || pools.mixed;

  startBtn.disabled = true;
  stopBtn.disabled = false;

  for (let i = 1; i <= count; i += 1) {
    if (stopRequested) break;
    const action = actions[i % actions.length];
    progressEl.textContent = `Sending ${i}/${count}...`;
    await runAction(action);
    if (i < count && !stopRequested) {
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  progressEl.textContent = stopRequested ? 'Stopped' : `Completed (${count})`;
  startBtn.disabled = false;
  stopBtn.disabled = true;
});

stopBtn.addEventListener('click', () => {
  stopRequested = true;
  progressEl.textContent = 'Stopping...';
});

checkStatus();
setInterval(checkStatus, 10000);
