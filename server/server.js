import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import { verifyOrigin } from './middleware/authMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

// Always load server/.env relative to this file, regardless of working directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

// Core Express middleware
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Restricted CORS configuration so cookies work only with the configured frontend origin
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

// Basic CSRF origin check on state-changing requests
app.use(verifyOrigin);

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

// Authentication routes
app.use('/api/auth', authRoutes);

// Centralized 404 & error handlers (must come after all routes)
app.use(notFound);
app.use(errorHandler);

// Start the server ONLY after MongoDB connects successfully
async function startServer() {
  if (!process.env.JWT_SECRET) {
    console.error(
      'JWT_SECRET is missing. Copy server/.env.example to server/.env and set a strong random secret.'
    );
    process.exit(1);
  }

  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`TracePilot server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Server startup aborted because database connection failed.');
    process.exit(1);
  }
}

startServer();
