import Deployment from '../models/Deployment.js';
import RequestEvent from '../models/RequestEvent.js';
import { findOwnedProject, isValidObjectId } from './projectController.js';
import { calculatePercentile } from '../utils/analytics.js';

async function computeWindowStats(projectId, start, end) {
  const [agg] = await RequestEvent.aggregate([
    { $match: { projectId, timestamp: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: null,
        totalRequests: { $sum: 1 },
        avgLatency: { $avg: '$durationMs' },
        errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
        durations: { $push: '$durationMs' },
      },
    },
  ]);

  if (!agg || agg.totalRequests === 0) {
    return {
      totalRequests: 0,
      avgLatency: 0,
      p95Latency: 0,
      errorRate: 0,
    };
  }

  const sorted = agg.durations.sort((a, b) => a - b);
  return {
    totalRequests: agg.totalRequests,
    avgLatency: Number(agg.avgLatency.toFixed(1)),
    p95Latency: calculatePercentile(sorted, 95),
    errorRate: Number(((agg.errors / agg.totalRequests) * 100).toFixed(2)),
  };
}

export async function listDeployments(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const list = await Deployment.find({ projectId: project._id }).sort({ deployedAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      deployments: list.map((d) => ({ ...d, id: d._id })),
    });
  } catch (error) {
    next(error);
  }
}

export async function createDeployment(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const version = typeof req.body.version === 'string' ? req.body.version.trim() : '';
    if (!version) {
      return res.status(400).json({ success: false, message: 'Deployment version is required.' });
    }

    const deployedAt = req.body.deployedAt ? new Date(req.body.deployedAt) : new Date();
    if (Number.isNaN(deployedAt.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid deployment timestamp.' });
    }

    const description =
      typeof req.body.description === 'string' ? req.body.description.trim().slice(0, 300) : '';
    const commitHash =
      typeof req.body.commitHash === 'string' ? req.body.commitHash.trim().slice(0, 64) : '';

    const doc = await Deployment.create({
      projectId: project._id,
      version: version.slice(0, 40),
      deployedAt,
      description,
      commitHash,
      windowMinutes: Math.min(1440, Math.max(5, Number(req.body.windowMinutes) || 60)),
    });

    return res.status(201).json({
      success: true,
      deployment: { ...doc.toObject(), id: doc._id },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteDeployment(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    if (!isValidObjectId(req.params.deploymentId)) {
      return res.status(400).json({ success: false, message: 'Invalid deployment ID.' });
    }

    const deleted = await Deployment.findOneAndDelete({
      _id: req.params.deploymentId,
      projectId: project._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Deployment not found.' });
    }

    return res.status(200).json({ success: true, message: 'Deployment marker deleted.' });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/deployments/:deploymentId/compare?windowMinutes=60
 * Compares comparable windows immediately BEFORE and AFTER deployment timestamp.
 * Explicitly reports insufficientData when either window has fewer than 1 request
 * and avoids claiming causation.
 */
export async function compareDeployment(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    if (!isValidObjectId(req.params.deploymentId)) {
      return res.status(400).json({ success: false, message: 'Invalid deployment ID.' });
    }

    const deployment = await Deployment.findOne({
      _id: req.params.deploymentId,
      projectId: project._id,
    }).lean();
    if (!deployment) {
      return res.status(404).json({ success: false, message: 'Deployment not found.' });
    }

    const windowMinutes = Math.min(
      1440,
      Math.max(5, Number(req.query.windowMinutes) || deployment.windowMinutes || 60)
    );
    const windowMs = windowMinutes * 60 * 1000;
    const pivot = new Date(deployment.deployedAt);
    const beforeStart = new Date(pivot.getTime() - windowMs);
    const afterEnd = new Date(pivot.getTime() + windowMs);

    const [before, after] = await Promise.all([
      computeWindowStats(project._id, beforeStart, pivot),
      computeWindowStats(project._id, pivot, afterEnd),
    ]);

    const insufficientData = before.totalRequests === 0 || after.totalRequests === 0;

    return res.status(200).json({
      success: true,
      deployment: { ...deployment, id: deployment._id },
      windowMinutes,
      beforeRange: { start: beforeStart, end: pivot },
      afterRange: { start: pivot, end: afterEnd },
      before,
      after,
      insufficientData,
      note: 'Metric differences show correlation across the selected time windows and do not prove that this deployment caused the change.',
      deltas: {
        avgLatencyMs: Number((after.avgLatency - before.avgLatency).toFixed(1)),
        p95LatencyMs: Number((after.p95Latency - before.p95Latency).toFixed(1)),
        errorRatePct: Number((after.errorRate - before.errorRate).toFixed(2)),
        requestVolumeDiff: after.totalRequests - before.totalRequests,
      },
    });
  } catch (error) {
    next(error);
  }
}
