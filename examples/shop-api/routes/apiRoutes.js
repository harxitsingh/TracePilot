'use strict';

const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Order = require('../models/Order');

const router = express.Router();

// Escape regex special chars to prevent ReDoS on product search
function escapeRegex(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Guard simulation endpoints so they are disabled in production
function allowDemoOnly(req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      message: 'Simulation endpoints are disabled in production mode.',
    });
  }
  return next();
}

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'ShopAPI Example',
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1,
    database: mongoose.connection.name || null,
    simulationEnabled: process.env.NODE_ENV !== 'production',
    version: process.env.APP_VERSION || '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// List products
router.get('/products', async (req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, count: products.length, products });
  } catch (err) {
    next(err);
  }
});

// Get single product by ObjectId
router.get('/products/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID format.' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

// Create product
router.post('/products', async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const category = typeof req.body.category === 'string' ? req.body.category.trim() : 'general';
    const price = Number(req.body.price);
    const stock = req.body.stock !== undefined ? Number(req.body.stock) : 25;

    if (name.length < 2 || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide a valid name (2+ chars) and non-negative price.',
      });
    }

    const product = await Product.create({ name, category, price, stock });
    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

// Search products
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 60);
    const filter = q
      ? {
          $or: [
            { name: { $regex: escapeRegex(q), $options: 'i' } },
            { category: { $regex: escapeRegex(q), $options: 'i' } },
          ],
        }
      : {};
    const products = await Product.find(filter).limit(30);
    res.json({ success: true, query: q, count: products.length, products });
  } catch (err) {
    next(err);
  }
});

// List recent orders
router.get('/orders', async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(30);
    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    next(err);
  }
});

// Create order (uses first available product if productId omitted in quick demo)
router.post('/orders', async (req, res, next) => {
  try {
    const quantity = Math.min(100, Math.max(1, Number(req.body.quantity) || 1));
    let product = null;

    if (req.body.productId) {
      if (!mongoose.Types.ObjectId.isValid(req.body.productId)) {
        return res.status(400).json({ success: false, message: 'Invalid productId format.' });
      }
      product = await Product.findById(req.body.productId);
    } else {
      product = await Product.findOne();
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'No products found. Create a product first.',
      });
    }

    const totalPrice = Number((product.price * quantity).toFixed(2));
    const order = await Order.create({ productId: product._id, quantity, totalPrice });
    res.status(201).json({ success: true, order });
  } catch (err) {
    next(err);
  }
});

// --- Controlled Simulation Endpoints (disabled in production) ---

// Bounded artificial latency (default 600ms, clamped between 200ms and 2000ms)
router.get('/demo/slow', allowDemoOnly, async (req, res) => {
  const requested = Number(req.query.ms) || 600;
  const delayMs = Math.min(2000, Math.max(200, requested));
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  res.json({
    success: true,
    simulated: true,
    delayMs,
    message: `Simulated slow response (${delayMs}ms) — artificial latency for demo purposes.`,
  });
});

// Controlled HTTP 500 error (includes synthetic token= value to verify TracePilot redaction)
router.get('/demo/error', allowDemoOnly, (req, res, next) => {
  const err = new Error('Simulated checkout gateway failure for token=demo_redaction_check_123');
  err.statusCode = 500;
  next(err);
});

// Controlled real Mongoose failure (CastError triggers monitorMongoose failure hook)
router.get('/demo/db-error', allowDemoOnly, async (req, res, next) => {
  try {
    await Product.findOne({ _id: 'invalid_object_id_for_demo' });
    res.json({ success: true });
  } catch (err) {
    err.statusCode = 500;
    next(err);
  }
});

module.exports = router;
