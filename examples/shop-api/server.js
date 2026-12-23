'use strict';

const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const tracepilot = require('@tracepilot/express');

const PORT = Number(process.env.PORT) || 5001;
const MONGODB_URI = process.env.MONGODB_URI;
const TRACEPILOT_API_KEY = process.env.TRACEPILOT_API_KEY || '';
const TRACEPILOT_ENDPOINT =
  process.env.TRACEPILOT_ENDPOINT || 'http://localhost:5000/api/ingest/events';

const app = express();
app.use(express.json({ limit: '100kb' }));

// Initialize local @tracepilot/express SDK (gracefully no-ops if API key is missing)
const monitor = tracepilot({
  apiKey: TRACEPILOT_API_KEY,
  endpoint: TRACEPILOT_ENDPOINT,
  environment: process.env.NODE_ENV || 'development',
  version: process.env.APP_VERSION || '1.0.0',
  batchSize: 10,
  flushIntervalMs: 2500,
  captureStack: true,
  captureHealth: true,
  healthIntervalMs: 15000,
  ignoreRoutes: ['/favicon.ico', '/style.css', '/app.js'],
  onError: (err) => {
    console.warn('[TracePilot SDK]', err.message);
  },
});

// Register Mongoose plugin BEFORE requiring models so every schema receives the hooks
monitor.monitorMongoose(mongoose);

const Product = require('./models/Product');
const apiRoutes = require('./routes/apiRoutes');

// Attach request & health monitoring before API routes
app.use(monitor);

// Serve static vanilla JS control panel (no secrets exposed to browser)
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api', apiRoutes);

// Capture thrown Express errors for TracePilot before sending JSON response
app.use(monitor.captureError);

app.use((err, req, res, _next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error',
  });
});

// Seed 3 starter products into the SEPARATE tracepilot_shop_example DB if empty
async function seedStarterProducts() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany([
      { name: 'Mechanical Keyboard', category: 'electronics', price: 89.99, stock: 40 },
      { name: 'Ergonomic Mouse', category: 'electronics', price: 49.5, stock: 65 },
      { name: 'USB-C Hub', category: 'accessories', price: 34.0, stock: 80 },
    ]);
    console.log('Seeded 3 starter products into tracepilot_shop_example.');
  }
}

async function start() {
  if (!MONGODB_URI) {
    console.error('MONGODB_URI is missing in examples/shop-api/.env');
    process.exit(1);
  }

  // Always isolate ShopAPI data in its own database (never TracePilot's telemetry DB)
  const conn = await mongoose.connect(MONGODB_URI, {
    dbName: 'tracepilot_shop_example',
  });
  console.log(`ShopAPI MongoDB connected (host: ${conn.connection.host}, db: ${conn.connection.name})`);

  await seedStarterProducts();

  const server = app.listen(PORT, () => {
    console.log(`ShopAPI control panel running on http://localhost:${PORT}`);
    if (!TRACEPILOT_API_KEY) {
      console.warn('TRACEPILOT_API_KEY is empty — monitoring events will not be sent until configured.');
    }
  });

  // Graceful shutdown flushes buffered SDK events before exiting
  const shutdown = async () => {
    console.log('Shutting down ShopAPI cleanly...');
    server.close();
    await monitor.shutdown();
    await mongoose.disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('ShopAPI startup failed:', err.message);
  process.exit(1);
});
