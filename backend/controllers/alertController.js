import AlertRule from '../models/AlertRule.js';
import AlertHistory from '../models/AlertHistory.js';
import { findOwnedProject, isValidObjectId } from './projectController.js';

const ALLOWED_TYPES = [
  'error_rate',
  'avg_latency',
  'p95_latency',
  'memory_mb',
  'missing_heartbeat',
];

export async function listAlerts(req, res, next) {
  try {
    const project  = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const rules = await AlertRule.find({ projectId: project._id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      rules: rules.map((r) => ({ ...r, id: r._id })),
    });
  } catch (error) {
    next(error);
  }
}

export async function createAlert(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const type = String(req.body.type || '');
    const threshold = Number(req.body.threshold);

    if (name.length < 2) {
      return res.status(400).json({ success: false, message: 'Alert name must be at least 2 characters.' });
    }
    if (!ALLOWED_TYPES.includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid alert rule type.' });
    }
    if (!Number.isFinite(threshold) || threshold < 0) {
      return res.status(400).json({ success: false, message: 'Threshold must be a non-negative number.' });
    }

    const rule = await AlertRule.create({
      projectId: project._id,
      name,
      type,
      threshold,
      windowMinutes: Math.min(60, Math.max(1, Number(req.body.windowMinutes) || 5)),
      minSamples: Math.min(1000, Math.max(1, Number(req.body.minSamples) || 5)),
      cooldownMinutes: Math.min(1440, Math.max(1, Number(req.body.cooldownMinutes) || 15)),
      enabled: req.body.enabled !== false,
    });

    return res.status(201).json({
      success: true,
      rule: { ...rule.toObject(), id: rule._id },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateAlert(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    if (!isValidObjectId(req.params.ruleId)) {
      return res.status(400).json({ success: false, message: 'Invalid alert rule ID.' });
    }

    const rule = await AlertRule.findOne({ _id: req.params.ruleId, projectId: project._id });
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Alert rule not found.' });
    }

    if (req.body.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (name.length < 2 || name.length > 80) {
        return res.status(400).json({
          success: false,
          message: 'Alert name must be between 2 and 80 characters.',
        });
      }
      rule.name = name;
    }
    if (req.body.type !== undefined) {
      if (!ALLOWED_TYPES.includes(req.body.type)) {
        return res.status(400).json({ success: false, message: 'Invalid alert rule type.' });
      }
      rule.type = req.body.type;
    }
    if (req.body.threshold !== undefined) {
      const threshold = Number(req.body.threshold);
      if (!Number.isFinite(threshold) || threshold < 0) {
        return res.status(400).json({
          success: false,
          message: 'Threshold must be a non-negative number.',
        });
      }
      rule.threshold = threshold;
    }
    if (req.body.windowMinutes !== undefined) {
      rule.windowMinutes = Math.min(60, Math.max(1, Number(req.body.windowMinutes) || 5));
    }
    if (req.body.minSamples !== undefined) {
      rule.minSamples = Math.min(1000, Math.max(1, Number(req.body.minSamples) || 5));
    }
    if (req.body.cooldownMinutes !== undefined) {
      rule.cooldownMinutes = Math.min(1440, Math.max(1, Number(req.body.cooldownMinutes) || 15));
    }
    if (req.body.enabled !== undefined) rule.enabled = Boolean(req.body.enabled);

    await rule.save();

    return res.status(200).json({
      success: true,
      rule: { ...rule.toObject(), id: rule._id },
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleAlert(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    if (!isValidObjectId(req.params.ruleId)) {
      return res.status(400).json({ success: false, message: 'Invalid alert rule ID.' });
    }

    const rule = await AlertRule.findOne({ _id: req.params.ruleId, projectId: project._id });
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Alert rule not found.' });
    }

    rule.enabled = !rule.enabled;
    await rule.save();

    return res.status(200).json({
      success: true,
      rule: { ...rule.toObject(), id: rule._id },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteAlert(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    if (!isValidObjectId(req.params.ruleId)) {
      return res.status(400).json({ success: false, message: 'Invalid alert rule ID.' });
    }

    const deleted = await AlertRule.findOneAndDelete({
      _id: req.params.ruleId,
      projectId: project._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Alert rule not found.' });
    }

    await AlertHistory.deleteMany({ ruleId: deleted._id });

    return res.status(200).json({ success: true, message: 'Alert rule deleted.' });
  } catch (error) {
    next(error);
  }
}

export async function getAlertHistory(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const history = await AlertHistory.find({ projectId: project._id })
      .sort({ triggeredAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      success: true,
      history: history.map((h) => ({ ...h, id: h._id })),
    });
  } catch (error) {
    next(error);
  }
}

export async function markAlertsRead(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    await AlertHistory.updateMany({ projectId: project._id, read: false }, { $set: { read: true } });
    return res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
}
