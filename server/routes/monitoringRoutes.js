import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getOverview,
  getRequests,
  getRequestDetail,
  getEndpoints,
  getPerformance,
  getErrors,
  updateErrorStatus,
  getServerHealth,
  getDatabaseStats,
} from '../controllers/monitoringController.js';
import {
  listAlerts,
  createAlert,
  updateAlert,
  toggleAlert,
  deleteAlert,
  getAlertHistory,
  markAlertsRead,
} from '../controllers/alertController.js';
import {
  listDeployments,
  createDeployment,
  deleteDeployment,
  compareDeployment,
} from '../controllers/deploymentController.js';

const router = express.Router({ mergeParams: true });

// All monitoring endpoints require authenticated JWT cookie (ownership checked in controllers)
router.use(protect);

// Phase 5: Analytics & live history
router.get('/overview', getOverview);
router.get('/requests', getRequests);
router.get('/requests/:requestId', getRequestDetail);
router.get('/endpoints', getEndpoints);
router.get('/performance', getPerformance);

// Phase 6: Errors
router.get('/errors', getErrors);
router.patch('/errors/:errorId/status', updateErrorStatus);

// Phase 7: Server Health & Database Monitoring
router.get('/health', getServerHealth);
router.get('/database', getDatabaseStats);

// Phase 8: Alerts & Deployments
router.get('/alerts', listAlerts);
router.post('/alerts', createAlert);
router.put('/alerts/:ruleId', updateAlert);
router.patch('/alerts/:ruleId/toggle', toggleAlert);
router.delete('/alerts/:ruleId', deleteAlert);
router.get('/alerts/history', getAlertHistory);
router.patch('/alerts/history/read', markAlertsRead);

router.get('/deployments', listDeployments);
router.post('/deployments', createDeployment);
router.delete('/deployments/:deploymentId', deleteDeployment);
router.get('/deployments/:deploymentId/compare', compareDeployment);

export default router;
