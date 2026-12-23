import RequestEvent from '../models/RequestEvent.js';
import ErrorLog from '../models/ErrorLog.js';
import ServerMetric from '../models/ServerMetric.js';
import DbMetric from '../models/DbMetric.js';
import { findOwnedProject, isValidObjectId } from './projectController.js';

const RETENTION_DAYS = 7;

// Convert time-range query param into start Date, bucket size, and retention flag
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
 * Easy to explain in interviews: sort ascending, pick index ceil(p/100 * n) - 1.
 */
export function calculatePercentile(sortedValues, percentile) {
  if (!sortedValues || sortedValues.length === 0) return 0;
  const idx = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((percentile / 100) * sortedValues.length) - 1)
  );
  return Number(sortedValues[idx].toFixed(2));
}

/**
 * GET /api/projects/:id/overview?range=1h|24h|7d|30d
 */
export async function getOverview(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { range, since, windowMinutes, dateFormat, exceedsRetention, retentionDays } =
      parseTimeRange(req.query.range);

    const matchStage = { projectId: project._id, timestamp: { $gte: since } };

    // 1. Summary KPIs + status classes via MongoDB aggregation
    const [summaryAgg] = await RequestEvent.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          avgLatency: { $avg: '$durationMs' },
          errorCount: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
          s2xx: { $sum: { $cond: [{ $and: [{ $gte: ['$statusCode', 200] }, { $lt: ['$statusCode', 300] }] }, 1, 0] } },
          s3xx: { $sum: { $cond: [{ $and: [{ $gte: ['$statusCode', 300] }, { $lt: ['$statusCode', 400] }] }, 1, 0] } },
          s4xx: { $sum: { $cond: [{ $and: [{ $gte: ['$statusCode', 400] }, { $lt: ['$statusCode', 500] }] }, 1, 0] } },
          s5xx: { $sum: { $cond: [{ $gte: ['$statusCode', 500] }, 1, 0] } },
          durations: { $push: '$durationMs' },
        },
      },
    ]);

    const totalRequests = summaryAgg?.totalRequests || 0;
    const avgLatency = summaryAgg ? Number(summaryAgg.avgLatency.toFixed(1)) : 0;
    const errorCount = summaryAgg?.errorCount || 0;
    const errorRate = totalRequests ? Number(((errorCount / totalRequests) * 100).toFixed(2)) : 0;
    const successRate = totalRequests ? Number((100 - errorRate).toFixed(2)) : 0;
    const sortedDurations = (summaryAgg?.durations || []).sort((a, b) => a - b);
    const p95Latency = calculatePercentile(sortedDurations, 95);
    const rpm = Number((totalRequests / windowMinutes).toFixed(2));

    // 2. Time-series trends
    const seriesAgg = await RequestEvent.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$timestamp' } },
          requests: { $sum: 1 },
          errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
          avg: { $avg: '$durationMs' },
          durations: { $push: '$durationMs' },
          firstTs: { $min: '$timestamp' },
        },
      },
      { $sort: { firstTs: 1 } },
    ]);

    const requestVolume = seriesAgg.map((b) => ({ time: b._id, requests: b.requests, errors: b.errors }));
    const responseTime = seriesAgg.map((b) => {
      const sorted = b.durations.sort((a, c) => a - c);
      return {
        time: b._id,
        avg: Number(b.avg.toFixed(1)),
        p95: calculatePercentile(sorted, 95),
        p99: calculatePercentile(sorted, 99),
      };
    });
    const errorRateSeries = seriesAgg.map((b) => ({
      time: b._id,
      rate: b.requests ? Number(((b.errors / b.requests) * 100).toFixed(2)) : 0,
    }));

    const statusDistribution = totalRequests
      ? [
          { name: '2xx Success', value: Number((((summaryAgg.s2xx || 0) / totalRequests) * 100).toFixed(1)), color: '#22C55E' },
          { name: '3xx Redirect', value: Number((((summaryAgg.s3xx || 0) / totalRequests) * 100).toFixed(1)), color: '#22D3EE' },
          { name: '4xx Client', value: Number((((summaryAgg.s4xx || 0) / totalRequests) * 100).toFixed(1)), color: '#F59E0B' },
          { name: '5xx Server', value: Number((((summaryAgg.s5xx || 0) / totalRequests) * 100).toFixed(1)), color: '#EF4444' },
        ]
      : [];

    // 3. Slowest endpoints
    const slowestAgg = await RequestEvent.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { method: '$method', endpoint: '$endpoint' },
          requests: { $sum: 1 },
          avgLatency: { $avg: '$durationMs' },
          errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
        },
      },
      { $sort: { avgLatency: -1 } },
      { $limit: 5 },
    ]);

    const slowestEndpoints = slowestAgg.map((item) => ({
      id: `${item._id.method}-${item._id.endpoint}`,
      method: item._id.method,
      path: item._id.endpoint,
      requests: item.requests,
      avgLatency: Number(item.avgLatency.toFixed(1)),
      errorRate: Number(((item.errors / item.requests) * 100).toFixed(1)),
    }));

    const [recentErrors, recentRequests] = await Promise.all([
      ErrorLog.find({ projectId: project._id }).sort({ lastSeen: -1 }).limit(4).lean(),
      RequestEvent.find({ projectId: project._id }).sort({ timestamp: -1 }).limit(6).lean(),
    ]);

    return res.status(200).json({
      success: true,
      range,
      retentionDays,
      exceedsRetention,
      hasData: totalRequests > 0,
      kpis: { totalRequests, avgLatency, errorRate, successRate, p95Latency, rpm },
      requestVolume,
      responseTime,
      errorRateSeries,
      statusDistribution,
      slowestEndpoints,
      recentErrors: recentErrors.map((e) => ({
        id: e._id,
        errorType: e.errorType,
        message: e.message,
        endpoint: e.endpoint,
        method: e.method,
        statusCode: e.statusCode,
        occurrences: e.occurrences,
        lastSeen: e.lastSeen,
        status: e.status,
      })),
      recentRequests: recentRequests.map((r) => ({
        id: r.eventId,
        method: r.method,
        endpoint: r.endpoint,
        statusCode: r.statusCode,
        durationMs: r.durationMs,
        timestamp: r.timestamp,
      })),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/requests?page=1&limit=20&method=&status=&search=&range=
 */
export async function getRequests(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { since, exceedsRetention, retentionDays } = parseTimeRange(req.query.range || '7d');
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const filter = { projectId: project._id, timestamp: { $gte: since } };

    if (req.query.method && req.query.method !== 'ALL') {
      filter.method = String(req.query.method).toUpperCase();
    }
    if (req.query.status && req.query.status !== 'ALL') {
      const s = String(req.query.status);
      if (s === '2xx') filter.statusCode = { $gte: 200, $lt: 300 };
      else if (s === '3xx') filter.statusCode = { $gte: 300, $lt: 400 };
      else if (s === '4xx') filter.statusCode = { $gte: 400, $lt: 500 };
      else if (s === '5xx') filter.statusCode = { $gte: 500 };
    }
    if (req.query.search && String(req.query.search).trim()) {
      const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { endpoint: { $regex: escaped, $options: 'i' } },
        { eventId: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [total, docs] = await Promise.all([
      RequestEvent.countDocuments(filter),
      RequestEvent.find(filter)
        .sort({ timestamp: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      exceedsRetention,
      retentionDays,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      requests: docs.map((r) => ({
        id: r.eventId,
        method: r.method,
        endpoint: r.endpoint,
        statusCode: r.statusCode,
        durationMs: r.durationMs,
        environment: r.environment,
        version: r.version,
        errorFingerprint: r.errorFingerprint || null,
        timestamp: r.timestamp,
      })),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/requests/:requestId
 * Returns single request details plus any related ErrorLog.
 */
export async function getRequestDetail(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const reqDoc = await RequestEvent.findOne({
      projectId: project._id,
      eventId: req.params.requestId,
    }).lean();

    if (!reqDoc) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    let relatedError = null;
    if (reqDoc.errorFingerprint) {
      relatedError = await ErrorLog.findOne({
        projectId: project._id,
        fingerprint: reqDoc.errorFingerprint,
      }).lean();
    }

    return res.status(200).json({
      success: true,
      request: {
        id: reqDoc.eventId,
        method: reqDoc.method,
        endpoint: reqDoc.endpoint,
        statusCode: reqDoc.statusCode,
        durationMs: reqDoc.durationMs,
        environment: reqDoc.environment,
        version: reqDoc.version,
        timestamp: reqDoc.timestamp,
        relatedError: relatedError
          ? {
              id: relatedError._id,
              errorType: relatedError.errorType,
              message: relatedError.message,
              stackTrace: relatedError.stackTrace,
              status: relatedError.status,
              occurrences: relatedError.occurrences,
            }
          : null,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/endpoints?range=
 */
export async function getEndpoints(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { since, exceedsRetention, retentionDays } = parseTimeRange(req.query.range);

    const rows = await RequestEvent.aggregate([
      { $match: { projectId: project._id, timestamp: { $gte: since } } },
      {
        $group: {
          _id: { method: '$method', endpoint: '$endpoint' },
          requests: { $sum: 1 },
          avgLatency: { $avg: '$durationMs' },
          errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
          durations: { $push: '$durationMs' },
          lastCalled: { $max: '$timestamp' },
        },
      },
      { $sort: { requests: -1 } },
    ]);

    const endpoints = rows.map((row) => {
      const sorted = row.durations.sort((a, b) => a - b);
      const errorRate = Number(((row.errors / row.requests) * 100).toFixed(2));
      const avgLatency = Number(row.avgLatency.toFixed(1));
      return {
        id: `${row._id.method}-${row._id.endpoint}`,
        method: row._id.method,
        path: row._id.endpoint,
        requests: row.requests,
        avgLatency,
        p95Latency: calculatePercentile(sorted, 95),
        p99Latency: calculatePercentile(sorted, 99),
        errorRate,
        lastCalled: row.lastCalled,
        status: errorRate >= 5 || avgLatency > 500 ? 'critical' : errorRate >= 2 || avgLatency > 250 ? 'warning' : 'healthy',
      };
    });

    return res.status(200).json({ success: true, exceedsRetention, retentionDays, endpoints });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/performance?range=
 */
export async function getPerformance(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { since, dateFormat, windowMinutes, exceedsRetention, retentionDays } =
      parseTimeRange(req.query.range);

    const [allDurationsAgg, trendAgg, slowRequests] = await Promise.all([
      RequestEvent.aggregate([
        { $match: { projectId: project._id, timestamp: { $gte: since } } },
        { $group: { _id: null, count: { $sum: 1 }, avg: { $avg: '$durationMs' }, durations: { $push: '$durationMs' } } },
      ]),
      RequestEvent.aggregate([
        { $match: { projectId: project._id, timestamp: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: '$timestamp' } },
            requests: { $sum: 1 },
            avg: { $avg: '$durationMs' },
            durations: { $push: '$durationMs' },
            firstTs: { $min: '$timestamp' },
          },
        },
        { $sort: { firstTs: 1 } },
      ]),
      RequestEvent.find({ projectId: project._id, timestamp: { $gte: since }, durationMs: { $gte: 300 } })
        .sort({ durationMs: -1 })
        .limit(15)
        .lean(),
    ]);

    const sortedAll = (allDurationsAgg[0]?.durations || []).sort((a, b) => a - b);
    const total = allDurationsAgg[0]?.count || 0;
    const peakBucket = trendAgg.reduce((max, b) => (b.requests > max ? b.requests : max), 0);

    return res.status(200).json({
      success: true,
      exceedsRetention,
      retentionDays,
      hasData: total > 0,
      summary: {
        totalRequests: total,
        avgLatency: allDurationsAgg[0] ? Number(allDurationsAgg[0].avg.toFixed(1)) : 0,
        p95Latency: calculatePercentile(sortedAll, 95),
        p99Latency: calculatePercentile(sortedAll, 99),
        peakThroughput: peakBucket,
        avgRpm: Number((total / windowMinutes).toFixed(2)),
      },
      trends: trendAgg.map((b) => {
        const sorted = b.durations.sort((a, c) => a - c);
        return {
          time: b._id,
          requests: b.requests,
          avg: Number(b.avg.toFixed(1)),
          p95: calculatePercentile(sorted, 95),
          p99: calculatePercentile(sorted, 99),
        };
      }),
      slowRequests: slowRequests.map((r) => ({
        id: r.eventId,
        method: r.method,
        endpoint: r.endpoint,
        statusCode: r.statusCode,
        durationMs: r.durationMs,
        timestamp: r.timestamp,
      })),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/errors?status=all|unresolved|resolved&search=
 */
export async function getErrors(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const filter = { projectId: project._id };
    if (req.query.status === 'resolved' || req.query.status === 'unresolved') {
      filter.status = req.query.status;
    }
    if (req.query.search && String(req.query.search).trim()) {
      const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { errorType: { $regex: escaped, $options: 'i' } },
        { message: { $regex: escaped, $options: 'i' } },
        { endpoint: { $regex: escaped, $options: 'i' } },
      ];
    }

    const errors = await ErrorLog.find(filter).sort({ lastSeen: -1 }).limit(100).lean();

    return res.status(200).json({
      success: true,
      errors: errors.map((e) => ({
        id: e._id,
        fingerprint: e.fingerprint,
        errorType: e.errorType,
        message: e.message,
        stackTrace: e.stackTrace || '',
        method: e.method,
        endpoint: e.endpoint,
        statusCode: e.statusCode,
        lastRequestId: e.lastRequestId,
        occurrences: e.occurrences,
        firstSeen: e.firstSeen,
        lastSeen: e.lastSeen,
        status: e.status,
      })),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/projects/:id/errors/:errorId/status
 */
export async function updateErrorStatus(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    if (!isValidObjectId(req.params.errorId)) {
      return res.status(400).json({ success: false, message: 'Invalid error ID.' });
    }

    const nextStatus = req.body.status === 'resolved' ? 'resolved' : 'unresolved';
    const updated = await ErrorLog.findOneAndUpdate(
      { _id: req.params.errorId, projectId: project._id },
      { $set: { status: nextStatus } },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Error not found in this project.' });
    }

    return res.status(200).json({
      success: true,
      error: {
        id: updated._id,
        status: updated.status,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/health?range=
 * Returns Node.js PROCESS-level health snapshots.
 */
export async function getServerHealth(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { since, exceedsRetention, retentionDays } = parseTimeRange(req.query.range || '1h');
    const docs = await ServerMetric.find({ projectId: project._id, timestamp: { $gte: since } })
      .sort({ timestamp: 1 })
      .limit(120)
      .lean();

    const latest = docs[docs.length - 1] || null;
    const isOnline = latest ? Date.now() - new Date(latest.timestamp).getTime() < 2 * 60 * 1000 : false;

    return res.status(200).json({
      success: true,
      exceedsRetention,
      retentionDays,
      hasData: docs.length > 0,
      status: isOnline ? 'online' : 'offline',
      latest: latest
        ? {
            cpuPercent: latest.cpuPercent,
            memoryRssMb: latest.memoryRssMb,
            heapUsedMb: latest.heapUsedMb,
            heapTotalMb: latest.heapTotalMb,
            uptimeSec: latest.uptimeSec,
            eventLoopDelayMs: latest.eventLoopDelayMs,
            lastHeartbeat: latest.timestamp,
          }
        : null,
      timeline: docs.map((d) => ({
        time: new Date(d.timestamp).toTimeString().slice(0, 5),
        cpu: d.cpuPercent,
        memoryRssMb: d.memoryRssMb,
        heapUsedMb: d.heapUsedMb,
        eventLoop: d.eventLoopDelayMs ?? 0,
      })),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/database?range=
 * Returns Mongoose/MongoDB operation metadata stats (never documents or query values).
 */
export async function getDatabaseStats(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { since, dateFormat, exceedsRetention, retentionDays } = parseTimeRange(req.query.range);
    const match = { projectId: project._id, timestamp: { $gte: since } };

    const [summaryAgg, modelsAgg, trendAgg, slowOps] = await Promise.all([
      DbMetric.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalOps: { $sum: 1 },
            avgDuration: { $avg: '$durationMs' },
            failures: { $sum: { $cond: [{ $eq: ['$success', false] }, 1, 0] } },
          },
        },
      ]),
      DbMetric.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$modelName',
            avgMs: { $avg: '$durationMs' },
            count: { $sum: 1 },
            failures: { $sum: { $cond: [{ $eq: ['$success', false] }, 1, 0] } },
          },
        },
        { $sort: { avgMs: -1 } },
      ]),
      DbMetric.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: '$timestamp' } },
            avgMs: { $avg: '$durationMs' },
            count: { $sum: 1 },
            firstTs: { $min: '$timestamp' },
          },
        },
        { $sort: { firstTs: 1 } },
      ]),
      DbMetric.find(match).sort({ durationMs: -1 }).limit(20).lean(),
    ]);

    const totalOps = summaryAgg[0]?.totalOps || 0;
    const failures = summaryAgg[0]?.failures || 0;

    return res.status(200).json({
      success: true,
      exceedsRetention,
      retentionDays,
      hasData: totalOps > 0,
      summary: {
        totalOps,
        avgDurationMs: summaryAgg[0] ? Number(summaryAgg[0].avgDuration.toFixed(2)) : 0,
        failureRate: totalOps ? Number(((failures / totalOps) * 100).toFixed(2)) : 0,
        modelsTracked: modelsAgg.length,
      },
      models: modelsAgg.map((m) => ({
        name: m._id,
        avgMs: Number(m.avgMs.toFixed(2)),
        count: m.count,
        failures: m.failures,
      })),
      trend: trendAgg.map((t) => ({ time: t._id, avgMs: Number(t.avgMs.toFixed(2)), count: t.count })),
      slowOperations: slowOps.map((op) => ({
        id: op.eventId,
        modelName: op.modelName,
        operation: op.operation,
        durationMs: op.durationMs,
        success: op.success,
        requestId: op.requestId,
        timestamp: op.timestamp,
      })),
    });
  } catch (error) {
    next(error);
  }
}
