'use strict';

/**
 * @tracepilot/express — Lightweight Express.js Monitoring SDK (Local Package)
 * --------------------------------------------------------------------------
 * Zero external dependencies. Uses only native Node.js modules and fetch.
 *
 * Security & privacy guarantees:
 * - Never captures passwords, Authorization headers, cookies, payment data,
 *   request/response bodies, sensitive query strings, or personal data.
 * - Never blocks Express request handling or crashes the host application.
 * - Timers are unref()'d so they never prevent clean process shutdown.
 * - NOT published to npm yet (install locally via file:../sdk).
 */

const crypto = require('node:crypto');
const { AsyncLocalStorage } = require('node:async_hooks');
const { monitorEventLoopDelay } = require('node:perf_hooks');

const requestContext = new AsyncLocalStorage();

// Strip secrets, tokens, emails, and query strings from captured error text
function sanitizeText(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/tp_live_[a-f0-9]+/gi, 'tp_live_[REDACTED]')
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://[REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
    .replace(/\b(password|token|secret|api[_-]?key|apikey)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .slice(0, maxLen)
    .trim();
}

// Convert dynamic IDs in URL paths into placeholders (:id / :uuid)
function normalizePath(req) {
  const raw = (req.originalUrl || req.url || '/').split('?')[0];
  if (req.route && req.route.path) {
    const base = req.baseUrl || '';
    const routePath = Array.isArray(req.route.path) ? req.route.path[0] : req.route.path;
    // Express clears req.baseUrl when an error exits a mounted Router into app-level middleware.
    // Reconstruct the mount prefix from originalUrl segment count so /api/products/:id stays intact.
    if (!base && routePath !== '/' && raw !== routePath) {
      const routeSegments = routePath.split('/').filter(Boolean);
      const rawSegments = raw.split('/').filter(Boolean);
      if (rawSegments.length > routeSegments.length) {
        const prefix = `/${rawSegments.slice(0, rawSegments.length - routeSegments.length).join('/')}`;
        return `${prefix}${routePath}`.slice(0, 200);
      }
    }
    return `${base}${routePath}`.slice(0, 200) || '/';
  }
  return raw
    .replace(/[a-f0-9]{24}/gi, ':id')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':uuid')
    .replace(/\/\d+(?=\/|$)/g, '/:id')
    .slice(0, 200);
}

function createTracePilot(options = {}) {
  const apiKey = options.apiKey || '';
  const endpoint = (options.endpoint || 'http://localhost:5000/api/ingest/events').replace(/\/$/, '');
  const environment = options.environment || process.env.NODE_ENV || 'development';
  const version = options.version || '';
  const batchSize =
    options.batchSize !== undefined && Number.isFinite(Number(options.batchSize))
      ? Math.max(1, Math.min(100, Math.round(Number(options.batchSize))))
      : 25;
  const flushIntervalMs =
    options.flushIntervalMs !== undefined && Number.isFinite(Number(options.flushIntervalMs))
      ? Math.max(500, Number(options.flushIntervalMs))
      : 3000;
  const maxQueueSize =
    options.maxQueueSize !== undefined && Number.isFinite(Number(options.maxQueueSize))
      ? Math.max(batchSize, Math.round(Number(options.maxQueueSize)))
      : Math.max(batchSize, 500);
  const timeoutMs =
    options.timeoutMs !== undefined && Number.isFinite(Number(options.timeoutMs))
      ? Math.max(200, Number(options.timeoutMs))
      : 4000;
  const maxRetries =
    options.maxRetries !== undefined && Number.isFinite(Number(options.maxRetries))
      ? Math.max(0, Math.min(3, Math.round(Number(options.maxRetries))))
      : 2;
  const captureStack = Boolean(options.captureStack); // Off by default; opt-in
  const captureHealth = options.captureHealth !== false;
  const healthIntervalMs =
    options.healthIntervalMs !== undefined && Number.isFinite(Number(options.healthIntervalMs))
      ? Math.max(5000, Number(options.healthIntervalMs))
      : 30000;
  const ignoreRoutes = Array.isArray(options.ignoreRoutes)
    ? options.ignoreRoutes
    : ['/favicon.ico'];
  const onError = typeof options.onError === 'function' ? options.onError : () => {};

  const queue = [];
  let flushing = false;
  let stopped = false;

  // Bounded queue push — drops oldest event if full so host memory stays bounded
  function enqueue(event) {
    if (stopped || !apiKey) return;
    if (queue.length >= maxQueueSize) {
      queue.shift();
    }
    queue.push(event);
    if (queue.length >= batchSize) {
      flush().catch(() => {});
    }
  }

  async function sendBatch(events) {
    let attempt = 0;
    while (attempt <= maxRetries) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      if (typeof timer.unref === 'function') timer.unref();

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-tracepilot-key': apiKey,
          },
          body: JSON.stringify({ events }),
          signal: controller.signal,
        });
        clearTimeout(timer);

        // Do not retry 4xx auth/validation failures
        if (res.ok || (res.status >= 400 && res.status < 500)) {
          if (!res.ok) onError(new Error(`TracePilot ingest returned HTTP ${res.status}`));
          return res.ok;
        }
      } catch (err) {
        clearTimeout(timer);
        if (attempt === maxRetries) {
          onError(err);
          return false;
        }
      }

      attempt += 1;
      await new Promise((r) => {
        const backoff = setTimeout(r, 250 * attempt);
        if (typeof backoff.unref === 'function') backoff.unref();
      });
    }
    return false;
  }

  async function flush() {
    if (flushing || queue.length === 0 || !apiKey) return;
    flushing = true;
    try {
      while (queue.length > 0) {
        const batch = queue.splice(0, batchSize);
        await sendBatch(batch);
      }
    } finally {
      flushing = false;
    }
  }

  // Periodic background batch flush (unref prevents blocking exit)
  const flushTimer = setInterval(() => {
    flush().catch(() => {});
  }, flushIntervalMs);
  if (typeof flushTimer.unref === 'function') flushTimer.unref();

  // --- Process-level Health Monitoring (Node.js native modules) ---
  let lastCpuUsage = process.cpuUsage();
  let lastCpuTime = process.hrtime.bigint();
  let elHistogram = null;

  if (captureHealth && typeof monitorEventLoopDelay === 'function') {
    try {
      elHistogram = monitorEventLoopDelay({ resolution: 20 });
      elHistogram.enable();
    } catch {
      elHistogram = null;
    }
  }

  function collectHealthSample() {
    try {
      const nowTime = process.hrtime.bigint();
      const elapsedUs = Number(nowTime - lastCpuTime) / 1000;
      const cpuDelta = process.cpuUsage(lastCpuUsage);
      lastCpuUsage = process.cpuUsage();
      lastCpuTime = nowTime;

      const cpuPercent =
        elapsedUs > 0 ? ((cpuDelta.user + cpuDelta.system) / elapsedUs) * 100 : 0;
      const mem = process.memoryUsage();
      const eventLoopDelayMs = elHistogram ? elHistogram.mean / 1e6 : null;
      if (elHistogram) elHistogram.reset();

      enqueue({
        eventId: `hlth_${crypto.randomUUID()}`,
        type: 'health',
        cpuPercent: Number(Math.max(0, cpuPercent).toFixed(2)),
        memoryRssMb: Number((mem.rss / (1024 * 1024)).toFixed(2)),
        heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
        heapTotalMb: Number((mem.heapTotal / (1024 * 1024)).toFixed(2)),
        uptimeSec: Math.round(process.uptime()),
        eventLoopDelayMs:
          eventLoopDelayMs !== null && Number.isFinite(eventLoopDelayMs)
            ? Number(eventLoopDelayMs.toFixed(2))
            : null,
        environment,
        version,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Never crash host process
    }
  }

  let healthTimer = null;
  if (captureHealth && apiKey) {
    healthTimer = setInterval(collectHealthSample, healthIntervalMs);
    if (typeof healthTimer.unref === 'function') healthTimer.unref();
  }

  // --- Express Request Monitoring Middleware ---
  function middleware(req, res, next) {
    const startNs = process.hrtime.bigint(); // Monotonic high-resolution timer
    const requestId = `req_${crypto.randomUUID()}`;
    req.tracepilotId = requestId;

    const rawPath = (req.originalUrl || req.url || '/').split('?')[0];
    if (ignoreRoutes.includes(rawPath)) {
      return next();
    }

    let recorded = false;
    const record = () => {
      if (recorded) return;
      recorded = true;
      try {
        const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
        const capturedErr = req._tracepilotError || null;

        enqueue({
          eventId: requestId,
          type: 'request',
          method: req.method,
          endpoint: normalizePath(req),
          statusCode: res.statusCode,
          durationMs: Number(Math.max(0, durationMs).toFixed(2)),
          environment,
          version,
          timestamp: new Date().toISOString(),
          ...(capturedErr
            ? {
                errorType: capturedErr.errorType,
                errorMessage: capturedErr.message,
                stackTrace: capturedErr.stackTrace,
                errorCaptured: true,
              }
            : {}),
        });
      } catch {
        // Swallow monitoring errors to protect host requests
      }
    };

    res.on('finish', record);
    res.on('close', () => {
      if (!res.writableEnded) record();
    });
    requestContext.run({ requestId }, () => next());
  }

  // --- Explicit Express Error-Handling Middleware ---
  middleware.captureError = function captureError(err, req, res, next) {
    try {
      const errorType = sanitizeText(err?.name || 'Error', 120) || 'Error';
      const message = sanitizeText(err?.message || 'Unhandled application error', 500);
      const stackTrace = captureStack && err?.stack ? sanitizeText(err.stack, 4000) : '';
      const requestId = req.tracepilotId || `req_${crypto.randomUUID()}`;
      req._tracepilotError = { errorType, message, stackTrace };

      // Capture immediately for standalone error tracking (works even if headers already sent)
      enqueue({
        eventId: `err_${crypto.randomUUID()}`,
        type: 'error',
        requestId,
        method: req.method,
        endpoint: normalizePath(req),
        statusCode: err?.statusCode || err?.status || (res.statusCode >= 400 ? res.statusCode : 500),
        errorType,
        message,
        stackTrace,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Never block Express error pipeline
    }
    next(err);
  };

  // --- Explicit Mongoose Operation Monitoring Plugin ---
  // Captures ONLY modelName, operation, durationMs, success, requestId, timestamp.
  // Never captures documents, query values, credentials, or connection strings.
  const monitoredMongooseInstances = new WeakSet();

  middleware.monitorMongoose = function monitorMongoose(mongooseInstance) {
    if (!mongooseInstance || typeof mongooseInstance.plugin !== 'function') return;
    if (monitoredMongooseInstances.has(mongooseInstance)) return;
    monitoredMongooseInstances.add(mongooseInstance);

    const ops = [
      'find',
      'findOne',
      'findOneAndUpdate',
      'findOneAndDelete',
      'updateOne',
      'updateMany',
      'deleteOne',
      'deleteMany',
      'countDocuments',
      'aggregate',
      'save',
    ];

    function recordDbOp(target, op, success) {
      try {
        if (!target || !target._tpStartNs || target._tpRecorded) return;
        target._tpRecorded = true;
        const durationMs = Number(process.hrtime.bigint() - target._tpStartNs) / 1e6;
        const modelName =
          target?.model?.modelName ||
          target?._model?.modelName ||
          target?.constructor?.modelName ||
          'UnknownModel';
        const ctx = requestContext.getStore();

        enqueue({
          eventId: `db_${crypto.randomUUID()}`,
          type: 'db',
          modelName: sanitizeText(modelName, 80),
          operation: op,
          durationMs: Number(Math.max(0, durationMs).toFixed(2)),
          success: Boolean(success),
          requestId: ctx?.requestId || '',
          timestamp: new Date().toISOString(),
        });
      } catch {
        // Never interfere with Mongoose queries
      }
    }

    mongooseInstance.plugin((schema) => {
      for (const op of ops) {
        schema.pre(op, function tracePre() {
          this._tpStartNs = process.hrtime.bigint();
          this._tpRecorded = false;
        });

        schema.post(op, function tracePostSuccess() {
          recordDbOp(this, op, true);
        });

        // Error-handling post hook (3 args in Mongoose) captures failed operations
        schema.post(op, function tracePostError(err, _res, next) {
          recordDbOp(this, op, false);
          next(err);
        });
      }
    });
  };

  // Expose manual health collection, flush, and graceful shutdown
  middleware.collectHealth = collectHealthSample;
  middleware.flush = flush;
  middleware.shutdown = async function shutdown() {
    clearInterval(flushTimer);
    if (healthTimer) clearInterval(healthTimer);
    if (elHistogram && typeof elHistogram.disable === 'function') elHistogram.disable();
    await flush();
    stopped = true;
  };

  return middleware;
}

module.exports = createTracePilot;
