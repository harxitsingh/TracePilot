import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import ingestRoutes from './routes/ingestRoutes.js';
import monitoringRoutes from './routes/monitoringRoutes.js';
import { verifyOrigin } from './middleware/authMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { initSocketIO, getIO } from './services/socket.js';
import { startAlertScheduler, stopAlertScheduler } from './services/alertEvaluator.js';

// Always load backend/.env relative to this file, regardless of working directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';
const CLIENT_URL = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

// Trust first reverse proxy hop (e.g. Render/Railway) for rate limiting & HTTPS cookies
if (isProduction) {
  app.set('trust proxy', 1);
}

// Core Express middleware (250kb limit supports batched telemetry payloads cleanly)
app.use(express.json({ limit: '250kb' }));
app.use(cookieParser());

// Basic HTTP security headers (no extra dependency required)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  next();
});

// Restricted CORS configuration so cookies work only with the configured frontend origin
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-tracepilot-key'],
  })
);

// Basic CSRF origin check on browser state-changing requests (skip API-key ingestion)
app.use((req, res, next) => {
  if (req.path.startsWith('/api/ingest')) {
    return next();
  }
  return verifyOrigin(req, res, next);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'TracePilot API',
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Core API routes
app.use('/api/auth', authRoutes);
app.use('/api/ingest', ingestRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/:id', monitoringRoutes);

// Centralized 404 & error handlers (must come after all routes)
app.use(notFound);
app.use(errorHandler);

// Validate required environment variables before connecting
function validateEnv() {
  if (!process.env.JWT_SECRET) {
    console.error(
      'JWT_SECRET is missing. Copy backend/.env.example to backend/.env and set a strong random secret.'
    );
    process.exit(1);
  }
  if (isProduction) {
    if (!process.env.MONGO_URI) {
      console.error('MONGO_URI is required in production.');
      process.exit(1);
    }
    if (!process.env.CLIENT_URL) {
      console.error('CLIENT_URL is required in production for CORS and CSRF protection.');
      process.exit(1);
    }
    if (process.env.JWT_SECRET.length < 32) {
      console.error('JWT_SECRET must be at least 32 characters long in production.');
      process.exit(1);
    }
  }
}

// Graceful shutdown stops alert scheduler, Socket.IO, HTTP server, and MongoDB
function registerShutdownHandlers() {
  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\nReceived ${signal}. Closing TracePilot server gracefully...`);
    stopAlertScheduler();
    const io = getIO();
    if (io) io.close();
    httpServer.close(async () => {
      try {
        await mongoose.connection.close();
      } catch {
        // Ignore close errors during shutdown
      }
      process.exit(0);
    });
    // Fallback timeout so the process cannot hang indefinitely
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

// Start the server ONLY after MongoDB connects successfully
async function startServer() {
  validateEnv();

  try {
    await connectDB();
    initSocketIO(httpServer, CLIENT_URL);
    startAlertScheduler(60000);
    registerShutdownHandlers();

    httpServer.listen(PORT, () => {
      console.log(`TracePilot server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Server startup aborted because database connection failed.');
    process.exit(1);
  }
}

startServer();
