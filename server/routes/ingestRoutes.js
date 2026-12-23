import express from 'express';
import rateLimit from 'express-rate-limit';
import { ingestEvents } from '../controllers/ingestController.js';

const router = express.Router();

// Dedicated ingestion rate limiter (generous enough for SDK batches, blocks floods)
const ingestLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // up to 120 batches/min per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Ingestion rate limit exceeded. Please slow down batch frequency.',
  },
});

router.post('/events', ingestLimiter, ingestEvents);

export default router;
