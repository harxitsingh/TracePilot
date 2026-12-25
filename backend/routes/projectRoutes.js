import express from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/authMiddleware.js';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';
import {
  createApiKey,
  listApiKeys,
  revokeApiKey,
  regenerateApiKey,
} from '../controllers/apiKeyController.js';

const router = express.Router();

// Rate limiter for sensitive API key mutation operations
const apiKeyMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit key generate/revoke/regenerate actions per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many API key requests. Please wait a few minutes and try again.',
  },
});

// Every project & API key route requires a verified HTTP-only JWT session
router.use(protect);

// Project CRUD routes
router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

// Project-scoped API key routes
router.post('/:id/keys', apiKeyMutationLimiter, createApiKey);
router.get('/:id/keys', listApiKeys);
router.patch('/:id/keys/:keyId/revoke', apiKeyMutationLimiter, revokeApiKey);
router.post('/:id/keys/:keyId/regenerate', apiKeyMutationLimiter, regenerateApiKey);

export default router;
