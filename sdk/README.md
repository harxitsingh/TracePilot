# `@tracepilot/express` (Local Development SDK)

Lightweight, zero-dependency Express.js monitoring middleware for TracePilot.

> **Status:** Local package only — **NOT published to npm**.

## Local Installation

Inside another Express.js project:

```bash
npm install ../TracePilot/sdk
```

Or add to your `package.json`:

```json
{
  "dependencies": {
    "@tracepilot/express": "file:../sdk"
  }
}
```

## Usage

```js
const express = require('express');
const mongoose = require('mongoose');
const tracepilot = require('@tracepilot/express');

const app = express();

const monitor = tracepilot({
  apiKey: process.env.TRACEPILOT_API_KEY,
  endpoint: process.env.TRACEPILOT_ENDPOINT || 'http://localhost:5000/api/ingest/events',
  environment: process.env.NODE_ENV || 'development',
  version: '1.0.0',
  captureStack: false, // Set true only if you explicitly want sanitized stack traces
});

// 1. Optional: monitor Mongoose operations (metadata only, never documents or query values)
monitor.monitorMongoose(mongoose);

// 2. Attach request & process health middleware before routes
app.use(monitor);

app.get('/api/items', async (req, res) => {
  res.json({ ok: true });
});

// 3. Optional: capture thrown Express errors (before final error handler)
app.use(monitor.captureError);

app.use((err, req, res, next) => {
  res.status(500).json({ error: 'Internal server error' });
});

// 4. Optional graceful shutdown
process.on('SIGTERM', async () => {
  await monitor.shutdown();
  process.exit(0);
});
```

## What It Captures (and Never Captures)

**Captures:** HTTP method, normalized route pattern, status code, monotonic duration (`process.hrtime.bigint()`), timestamp, unique request ID, environment, version, process CPU/RAM/heap/uptime/event loop delay, sanitized error metadata, and Mongoose operation name + duration.

**Never captures:** Passwords, `Authorization` headers, cookies, payment info, request/response bodies, sensitive query strings, database documents, query values, or connection strings.
