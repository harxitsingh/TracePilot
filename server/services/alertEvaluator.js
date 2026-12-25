import AlertRule from '../models/AlertRule.js';
import AlertHistory from '../models/AlertHistory.js';
import RequestEvent from '../models/RequestEvent.js';
import ServerMetric from '../models/ServerMetric.js';
import { calculatePercentile } from '../utils/analytics.js';
import { emitToProject } from './socket.js';

/**
 * Evaluates a single enabled AlertRule against live MongoDB telemetry.
 * Enforces windowMinutes, minSamples, and cooldownMinutes to avoid alert spam.
 */
export async function evaluateSingleRule(rule) {
  const now = Date.now();
  const windowStart = new Date(now - rule.windowMinutes * 60 * 1000);

  // Respect cooldown period to prevent duplicate alert firing
  if (rule.lastTriggeredAt) {
    const elapsedMs = now - new Date(rule.lastTriggeredAt).getTime();
    if (elapsedMs < rule.cooldownMinutes * 60 * 1000) {
      return null;
    }
  }

  let observedValue = null;
  let triggered = false;
  let message = '';

  if (rule.type === 'missing_heartbeat') {
    const latest = await ServerMetric.findOne({ projectId: rule.projectId })
      .sort({ timestamp: -1 })
      .lean();
    if (!latest) return null; // Never fire before app sends its first heartbeat

    const minutesSilent = (now - new Date(latest.timestamp).getTime()) / 60000;
    observedValue = Number(minutesSilent.toFixed(1));
    if (minutesSilent > rule.threshold) {
      triggered = true;
      message = `No heartbeat received for ${observedValue}m (threshold: ${rule.threshold}m).`;
    }
  } else if (rule.type === 'memory_mb') {
    const samples = await ServerMetric.find({
      projectId: rule.projectId,
      timestamp: { $gte: windowStart },
    }).lean();
    if (samples.length < rule.minSamples) return null;

    const avgMem = samples.reduce((sum, s) => sum + s.memoryRssMb, 0) / samples.length;
    observedValue = Number(avgMem.toFixed(1));
    if (observedValue > rule.threshold) {
      triggered = true;
      message = `Average process memory ${observedValue} MB exceeded ${rule.threshold} MB.`;
    }
  } else {
    const [agg] = await RequestEvent.aggregate([
      { $match: { projectId: rule.projectId, timestamp: { $gte: windowStart } } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          avgLatency: { $avg: '$durationMs' },
          errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
          durations: { $push: '$durationMs' },
        },
      },
    ]);

    if (!agg || agg.count < rule.minSamples) return null;

    if (rule.type === 'error_rate') {
      observedValue = Number(((agg.errors / agg.count) * 100).toFixed(2));
      if (observedValue > rule.threshold) {
        triggered = true;
        message = `Error rate ${observedValue}% exceeded ${rule.threshold}% over ${rule.windowMinutes}m.`;
      }
    } else if (rule.type === 'avg_latency') {
      observedValue = Number(agg.avgLatency.toFixed(1));
      if (observedValue > rule.threshold) {
        triggered = true;
        message = `Average latency ${observedValue}ms exceeded ${rule.threshold}ms over ${rule.windowMinutes}m.`;
      }
    } else if (rule.type === 'p95_latency') {
      const sorted = agg.durations.sort((a, b) => a - b);
      observedValue = calculatePercentile(sorted, 95);
      if (observedValue > rule.threshold) {
        triggered = true;
        message = `P95 latency ${observedValue}ms exceeded ${rule.threshold}ms over ${rule.windowMinutes}m.`;
      }
    }
  }

  if (!triggered) return null;

  const entry = await AlertHistory.create({
    projectId: rule.projectId,
    ruleId: rule._id,
    ruleName: rule.name,
    type: rule.type,
    observedValue,
    threshold: rule.threshold,
    message,
  });

  rule.lastTriggeredAt = new Date(now);
  await rule.save();

  emitToProject(rule.projectId, 'alert:triggered', {
    id: entry._id,
    ruleId: rule._id,
    ruleName: rule.name,
    type: rule.type,
    observedValue,
    threshold: rule.threshold,
    message,
    triggeredAt: entry.triggeredAt,
  });

  return entry;
}

let isEvaluating = false;

export async function runAlertEvaluationPass() {
  if (isEvaluating) return [];
  isEvaluating = true;
  try {
    const rules = await AlertRule.find({ enabled: true });
    const fired = [];
    for (const rule of rules) {
      try {
        const entry = await evaluateSingleRule(rule);
        if (entry) fired.push(entry);
      } catch (err) {
        console.error(`Alert evaluation failed for rule ${rule._id}:`, err.message);
      }
    }
    return fired;
  } finally {
    isEvaluating = false;
  }
}

let timerId = null;

export function startAlertScheduler(intervalMs = 60000) {
  if (timerId) return timerId;
  timerId = setInterval(() => {
    runAlertEvaluationPass().catch((err) => {
      console.error('Alert scheduler error:', err.message);
    });
  }, intervalMs);

  // Prevent background timer from keeping Node alive during shutdown
  if (typeof timerId.unref === 'function') {
    timerId.unref();
  }
  return timerId;
}

export function stopAlertScheduler() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}
