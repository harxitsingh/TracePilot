'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const tracepilot = require('../index.js');

function startCollectorStub() {
  const received = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body);
        if (Array.isArray(parsed.events)) {
          received.push(...parsed.events);
        }
        res.writeHead(202, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch {
        res.writeHead(400);
        res.end();
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({
        received,
        url: `http://127.0.0.1:${server.address().port}/api/ingest/events`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test('SDK captures normalized request path, status, duration and omits sensitive headers', async () => {
  const stub = await startCollectorStub();
  const monitor = tracepilot({
    apiKey: 'tp_live_' + 'a'.repeat(64),
    endpoint: stub.url,
    batchSize: 10,
    flushIntervalMs: 5000,
    captureHealth: false,
  });

  const srv = http.createServer((req, res) => {
    monitor(req, res, () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));

  await fetch(`http://127.0.0.1:${srv.address().port}/api/orders/507f1f77bcf86cd799439011?token=secret_q`, {
    headers: { Authorization: 'Bearer top_secret_jwt', Cookie: 'sid=private_cookie' },
  });

  await monitor.shutdown();
  await new Promise((r) => srv.close(r));
  await stub.close();

  assert.equal(stub.received.length, 1);
  const evt = stub.received[0];
  assert.equal(evt.type, 'request');
  assert.equal(evt.method, 'GET');
  assert.equal(evt.endpoint, '/api/orders/:id'); // ObjectId & query string stripped
  assert.equal(evt.statusCode, 200);
  assert.ok(evt.durationMs >= 0);

  const raw = JSON.stringify(evt);
  assert.ok(!raw.includes('secret_q'));
  assert.ok(!raw.includes('top_secret_jwt'));
  assert.ok(!raw.includes('private_cookie'));
});

test('SDK captureError redacts secrets and omits stack trace by default', async () => {
  const stub = await startCollectorStub();
  const monitor = tracepilot({
    apiKey: 'tp_live_' + 'b'.repeat(64),
    endpoint: stub.url,
    captureStack: false,
    captureHealth: false,
  });

  const fakeReq = { method: 'POST', originalUrl: '/api/login', url: '/api/login' };
  const fakeRes = { statusCode: 500 };
  let nextCalled = false;

  monitor.captureError(
    new Error('Auth failed password=mySecret token=tok_123 email=user@example.com'),
    fakeReq,
    fakeRes,
    () => {
      nextCalled = true;
    }
  );

  await monitor.shutdown();
  await stub.close();

  assert.equal(nextCalled, true);
  assert.equal(stub.received.length, 1);
  const errEvt = stub.received[0];
  assert.equal(errEvt.type, 'error');
  assert.equal(errEvt.stackTrace, ''); // stack off by default
  assert.ok(!errEvt.message.includes('mySecret'));
  assert.ok(!errEvt.message.includes('tok_123'));
  assert.ok(!errEvt.message.includes('user@example.com'));
});

test('SDK handles unreachable collector gracefully without crashing host app', async () => {
  let caughtErr = false;
  const monitor = tracepilot({
    apiKey: 'tp_live_' + 'c'.repeat(64),
    endpoint: 'http://127.0.0.1:59998/nope',
    timeoutMs: 400,
    maxRetries: 0,
    captureHealth: false,
    onError: () => {
      caughtErr = true;
    },
  });

  const srv = http.createServer((req, res) => {
    monitor(req, res, () => {
      res.writeHead(200);
      res.end('alive');
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));

  const res = await fetch(`http://127.0.0.1:${srv.address().port}/ping`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'alive');

  await monitor.shutdown();
  await new Promise((r) => srv.close(r));
  assert.equal(caughtErr, true);
});

test('SDK bounded queue drops oldest events when collector is slow', async () => {
  const received = [];
  let releaseFirst;
  let firstStarted;
  const firstBatchArrived = new Promise((r) => (firstStarted = r));
  const holdFirst = new Promise((r) => (releaseFirst = r));
  let batchCount = 0;

  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', async () => {
      batchCount += 1;
      const parsed = JSON.parse(body);
      if (batchCount === 1) {
        firstStarted();
        await holdFirst;
      }
      received.push(...(parsed.events || []));
      res.writeHead(202, { 'Content-Type': 'application/json' });
      res.end('{"success":true}');
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));

  const monitor = tracepilot({
    apiKey: 'tp_live_' + 'd'.repeat(64),
    endpoint: `http://127.0.0.1:${srv.address().port}/api/ingest/events`,
    batchSize: 5,
    maxQueueSize: 10,
    flushIntervalMs: 60000,
    timeoutMs: 3000,
    maxRetries: 0,
    captureHealth: false,
  });

  // Push 5 events to trigger batch 1 (held open by stub collector)
  for (let i = 0; i < 5; i++) {
    const req = { method: 'GET', originalUrl: `/api/first/${i}` };
    const res = { statusCode: 200, listeners: {}, on(ev, fn) { this.listeners[ev] = fn; } };
    monitor(req, res, () => res.listeners.finish());
  }
  await firstBatchArrived;

  // Push 30 more events while batch 1 is in flight (queue cap is 10 -> drops oldest 20)
  for (let i = 0; i < 30; i++) {
    const req = { method: 'GET', originalUrl: `/api/burst/${i}` };
    const res = { statusCode: 200, listeners: {}, on(ev, fn) { this.listeners[ev] = fn; } };
    monitor(req, res, () => res.listeners.finish());
  }

  releaseFirst();
  // Allow in-flight flush loop to drain remaining capped queue
  await new Promise((r) => setTimeout(r, 150));
  await monitor.shutdown();
  await new Promise((r) => srv.close(r));

  assert.equal(received.length, 15); // 5 in first batch + 10 retained in capped queue
});

test('SDK respects maxRetries: 0 without adding backoff retry delays', async () => {
  let errCount = 0;
  const start = Date.now();
  const monitor = tracepilot({
    apiKey: 'tp_live_' + 'e'.repeat(64),
    endpoint: 'http://127.0.0.1:59997/nope',
    timeoutMs: 300,
    maxRetries: 0,
    captureHealth: false,
    onError: () => {
      errCount += 1;
    },
  });

  const req = { method: 'GET', originalUrl: '/fast-fail' };
  const res = { statusCode: 200, listeners: {}, on(ev, fn) { this.listeners[ev] = fn; } };
  monitor(req, res, () => res.listeners.finish());
  await monitor.shutdown();
  const elapsed = Date.now() - start;

  assert.equal(errCount, 1);
  // With maxRetries=2 backoff alone would be >= 750ms (250 + 500)
  assert.ok(elapsed < 600, `Expected fast failure with maxRetries:0, took ${elapsed}ms`);
});

test('SDK marks request event errorCaptured:true when captureError already ran', async () => {
  const stub = await startCollectorStub();
  const monitor = tracepilot({
    apiKey: 'tp_live_' + 'f'.repeat(64),
    endpoint: stub.url,
    captureStack: false,
    captureHealth: false,
  });

  const req = { method: 'GET', originalUrl: '/boom', url: '/boom' };
  const res = {
    statusCode: 500,
    writableEnded: true,
    listeners: {},
    on(ev, fn) {
      this.listeners[ev] = fn;
    },
  };

  monitor(req, res, () => {
    monitor.captureError(new Error('Boom'), req, res, () => {
      res.listeners.finish();
    });
  });

  await monitor.shutdown();
  await stub.close();

  const errEvt = stub.received.find((e) => e.type === 'error');
  const reqEvt = stub.received.find((e) => e.type === 'request');
  assert.ok(errEvt, 'Expected standalone error event');
  assert.ok(reqEvt, 'Expected request event');
  assert.equal(reqEvt.errorCaptured, true);
  assert.equal(errEvt.requestId, reqEvt.eventId);
});

test('SDK does not retry HTTP 401/400 responses from collector', async () => {
  let attempts = 0;
  let onErrorCalled = false;
  const srv = http.createServer((req, res) => {
    attempts += 1;
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end('{"success":false}');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));

  const monitor = tracepilot({
    apiKey: 'tp_live_' + '1'.repeat(64),
    endpoint: `http://127.0.0.1:${srv.address().port}/api/ingest/events`,
    maxRetries: 2,
    captureHealth: false,
    onError: () => {
      onErrorCalled = true;
    },
  });

  const req = { method: 'GET', originalUrl: '/revoked' };
  const res = { statusCode: 200, listeners: {}, on(ev, fn) { this.listeners[ev] = fn; } };
  monitor(req, res, () => res.listeners.finish());
  await monitor.shutdown();
  await new Promise((r) => srv.close(r));

  assert.equal(attempts, 1);
  assert.equal(onErrorCalled, true);
});

test('SDK monitorMongoose guards against duplicate plugin registration', () => {
  let pluginCalls = 0;
  const fakeMongoose = {
    plugin() {
      pluginCalls += 1;
    },
  };
  const monitor = tracepilot({
    apiKey: '',
    captureHealth: false,
  });

  monitor.monitorMongoose(fakeMongoose);
  monitor.monitorMongoose(fakeMongoose);
  assert.equal(pluginCalls, 1);
  monitor.shutdown();
});

test('SDK preserves mounted Router prefix when Express clears req.baseUrl on errors', async () => {
  const stub = await startCollectorStub();
  const monitor = tracepilot({
    apiKey: 'tp_live_' + '2'.repeat(64),
    endpoint: stub.url,
    captureHealth: false,
  });

  // Simulate Express error-handling middleware after exiting app.use('/api', router)
  const req = {
    method: 'GET',
    originalUrl: '/api/products/507f1f77bcf86cd799439011?debug=1',
    baseUrl: '', // Cleared by Express when exiting Router
    route: { path: '/products/:id' },
  };
  const res = { statusCode: 500 };

  monitor.captureError(new Error('Router error'), req, res, () => {});
  await monitor.shutdown();
  await stub.close();

  assert.equal(stub.received.length, 1);
  assert.equal(stub.received[0].endpoint, '/api/products/:id');
});
