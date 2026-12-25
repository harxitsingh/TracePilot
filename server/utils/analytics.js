/**
 * Pure analytics helpers shared by monitoringController, deploymentController,
 * and alertEvaluator (avoids services importing helpers from controllers).
 */

export const RETENTION_DAYS = 7;

/**
 * Converts a query range ('1h' | '24h' | '7d' | '30d') into start/end Dates,
 * aggregation bucket format, and whether the window exceeds the TTL retention period.
 */
export function parseTimeRange(range = '24h') {
  const now = Date.now();
  const map = {
    '1h': { ms: 60 * 60 * 1000, minutes: 60, format: '%H:%M', exceedsRetention: false },
    '24h': { ms: 24 * 60 * 60 * 1000, minutes: 24 * 60, format: '%H:00', exceedsRetention: false },
    '7d': { ms: 7 * 24 * 60 * 60 * 1000, minutes: 7 * 24 * 60, format: '%m/%d', exceedsRetention: false },
    '30d': { ms: 30 * 24 * 60 * 60 * 1000, minutes: 30 * 24 * 60, format: '%m/%d', exceedsRetention: true },
  };
  const cfg = map[range] || map['24h'];
  return {
    range: map[range] ? range : '24h',
    since: new Date(now - cfg.ms),
    until: new Date(now),
    windowMinutes: cfg.minutes,
    dateFormat: cfg.format,
    exceedsRetention: cfg.exceedsRetention,
    retentionDays: RETENTION_DAYS,
  };
}

/**
 * Computes exact nearest-rank percentile on a sorted numeric array.
 * Formula: sort ascending, pick index ceil((percentile / 100) * n) - 1.
 */
export function calculatePercentile(sortedValues, percentile) {
  if (!sortedValues || sortedValues.length === 0) return 0;
  const idx = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((percentile / 100) * sortedValues.length) - 1)
  );
  return Number(sortedValues[idx].toFixed(2));
}
