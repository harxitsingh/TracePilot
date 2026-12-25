import crypto from 'node:crypto';
import RequestEvent from '../models/RequestEvent.js';
import ErrorLog from '../models/ErrorLog.js';
import IngestedErrorEvent from '../models/IngestedErrorEvent.js';
import ServerMetric from '../models/ServerMetric.js';
import DbMetric from '../models/DbMetric.js';
import { verifyApiKey } from '../utils/apiKey.js';
import { emitToProject } from '../services/socket.js';

const MAX_BATCH_SIZE = 100;
const ALLOWED_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];

// Basic sanitizer to strip obvious secrets, JWTs, or emails from error strings
function sanitizeText(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/tp_live_[a-f0-9]+/gi, 'tp_live_[REDACTED]')
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://[REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
    .replace(/\b(password|token|secret|api[_-]?key|apikey)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .slice(0, maxLen)
    .trim();
}

// Keep endpoints normalized and strip accidental query strings
function normalizeEndpoint(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '/';
  const withoutQuery = raw.split('?')[0].trim();
  return withoutQuery
    .replace(/[a-f0-9]{24}/gi, ':id')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':uuid')
    .replace(/\/\d+(?=\/|$)/g, '/:id')
    .slice(0, 200);
}

// Deterministic fingerprint so identical errors group under one ErrorLog record
function computeErrorFingerprint(projectId, errorType, method, endpoint, message) {
  const normalizedMsg = message.replace(/\d+/g, '#').toLowerCase();
  return crypto
    .createHash('sha256')
    .update(`${projectId}|${errorType}|${method}|${endpoint}|${normalizedMsg}`)
    .digest('hex')
    .slice(0, 32);
}

/**
 * POST /api/ingest/events
 * Secure batch ingestion endpoint for the TracePilot Express SDK.
 *
 * Security:
 * - Authenticates strictly via hashed API key (x-tracepilot-key or Bearer header).
 * - Derives projectId ONLY from the verified API key record.
 * - Never trusts any client-supplied projectId.
 * - Deduplicates events via unique eventId.
 * - Never stores request/response bodies, cookies, headers, or database documents.
 */
export async function ingestEvents(req, res, next) {
  try {
    let rawKey = req.headers['x-tracepilot-key'];
    if (!rawKey && typeof req.headers.authorization === 'string') {
      const match = req.headers.authorization.match(/^Bearer\s+(.+)$/i);
      if (match) rawKey = match[1].trim();
    }

    const verified = await verifyApiKey(rawKey);
    if (!verified) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or revoked API key.',
      });
    }

    const projectId = verified.projectId;
    const rawEvents = req.body?.events;

    if (!Array.isArray(rawEvents) || rawEvents.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body must include a non-empty events array.',
      });
    }

    if (rawEvents.length > MAX_BATCH_SIZE) {
      return res.status(400).json({
        success: false,
        message: `Batch size cannot exceed ${MAX_BATCH_SIZE} events.`,
      });
    }

    const requestDocs = [];
    const healthDocs = [];
    const dbDocs = [];
    const errorPayloads = [];
    let rejected = 0;

    for (const evt of rawEvents) {
      if (!evt || typeof evt !== 'object') {
        rejected += 1;
        continue;
      }

      const eventId =
        typeof evt.eventId === 'string' && evt.eventId.trim()
          ? evt.eventId.trim().slice(0, 80)
          : crypto.randomUUID();
      const nowMs = Date.now();
      const parsedTs = evt.timestamp ? new Date(evt.timestamp) : new Date(nowMs);
      const tsMs = parsedTs.getTime();
      const MAX_PAST_MS = 30 * 24 * 60 * 60 * 1000;
      const MAX_FUTURE_MS = 10 * 60 * 1000;
      const validTs =
        Number.isNaN(tsMs) || tsMs < nowMs - MAX_PAST_MS || tsMs > nowMs + MAX_FUTURE_MS
          ? new Date(nowMs)
          : parsedTs;

      if (evt.type === 'request') {
        const method = String(evt.method || 'GET').toUpperCase();
        const statusCode = Number(evt.statusCode);
        const durationMs = Number(evt.durationMs);

        if (
          !ALLOWED_METHODS.includes(method) ||
          !Number.isFinite(statusCode) ||
          statusCode < 100 ||
          statusCode > 599 ||
          !Number.isFinite(durationMs) ||
          durationMs < 0
        ) {
          rejected += 1;
          continue;
        }

        const endpoint = normalizeEndpoint(evt.endpoint);
        let errorFingerprint = null;
        let autoErrorPayload = null;

        // Compute fingerprint for 5xx responses (and link RequestEvent -> ErrorLog).
        // Only auto-create an ErrorLog if SDK captureError did NOT already emit a type:'error' event.
        if (statusCode >= 500) {
          const errorType = sanitizeText(evt.errorType || `HTTP_${statusCode}`, 120) || `HTTP_${statusCode}`;
          const message = sanitizeText(
            evt.errorMessage || `Server responded with HTTP ${statusCode} on ${method} ${endpoint}`,
            500
          );
          errorFingerprint = computeErrorFingerprint(projectId, errorType, method, endpoint, message);
          if (evt.errorCaptured !== true) {
            autoErrorPayload = {
              fingerprint: errorFingerprint,
              errorType,
              message,
              stackTrace: sanitizeText(evt.stackTrace || '', 4000),
              method,
              endpoint,
              statusCode,
              requestId: eventId,
              eventId,
              timestamp: validTs,
            };
          }
        }

        requestDocs.push({
          eventId,
          projectId,
          method,
          endpoint,
          statusCode: Math.round(statusCode),
          durationMs: Number(durationMs.toFixed(2)),
          environment: sanitizeText(evt.environment || 'development', 40),
          version: sanitizeText(evt.version || '', 40),
          errorFingerprint,
          timestamp: validTs,
          _autoErrorPayload: autoErrorPayload,
        });
      } else if (evt.type === 'error') {
        const method = ALLOWED_METHODS.includes(String(evt.method || '').toUpperCase())
          ? String(evt.method).toUpperCase()
          : 'GET';
        const endpoint = normalizeEndpoint(evt.endpoint);
        const errorType = sanitizeText(evt.errorType || 'Error', 120) || 'Error';
        const message = sanitizeText(evt.message || 'Unhandled application error', 500);
        const statusCode =
          Number.isFinite(Number(evt.statusCode)) && Number(evt.statusCode) >= 400
            ? Math.round(Number(evt.statusCode))
            : 500;

        errorPayloads.push({
          fingerprint: computeErrorFingerprint(projectId, errorType, method, endpoint, message),
          errorType,
          message,
          stackTrace: sanitizeText(evt.stackTrace || '', 4000),
          method,
          endpoint,
          statusCode,
          requestId: sanitizeText(evt.requestId || eventId, 80),
          eventId,
          timestamp: validTs,
        });
      } else if (evt.type === 'health') {
        const cpuPercent = Number(evt.cpuPercent);
        const memoryRssMb = Number(evt.memoryRssMb);
        const heapUsedMb = Number(evt.heapUsedMb);
        const heapTotalMb = Number(evt.heapTotalMb);
        const uptimeSec = Number(evt.uptimeSec);

        if (
          !Number.isFinite(cpuPercent) ||
          !Number.isFinite(memoryRssMb) ||
          !Number.isFinite(heapUsedMb) ||
          !Number.isFinite(heapTotalMb) ||
          !Number.isFinite(uptimeSec)
        ) {
          rejected += 1;
          continue;
        }

        healthDocs.push({
          eventId,
          projectId,
          cpuPercent: Math.max(0, Number(cpuPercent.toFixed(2))),
          memoryRssMb: Math.max(0, Number(memoryRssMb.toFixed(2))),
          heapUsedMb: Math.max(0, Number(heapUsedMb.toFixed(2))),
          heapTotalMb: Math.max(0, Number(heapTotalMb.toFixed(2))),
          uptimeSec: Math.max(0, Math.round(uptimeSec)),
          eventLoopDelayMs: Number.isFinite(Number(evt.eventLoopDelayMs))
            ? Math.max(0, Number(Number(evt.eventLoopDelayMs).toFixed(2)))
            : null,
          environment: sanitizeText(evt.environment || 'development', 40),
          version: sanitizeText(evt.version || '', 40),
          timestamp: validTs,
        });
      } else if (evt.type === 'db') {
        const modelName = sanitizeText(evt.modelName || '', 80);
        const operation = sanitizeText(evt.operation || '', 40);
        const durationMs = Number(evt.durationMs);

        if (!modelName || !operation || !Number.isFinite(durationMs) || durationMs < 0) {
          rejected += 1;
          continue;
        }

        dbDocs.push({
          eventId,
          projectId,
          modelName,
          operation,
          durationMs: Number(durationMs.toFixed(2)),
          success: evt.success !== false,
          requestId: sanitizeText(evt.requestId || '', 80),
          timestamp: validTs,
        });
      } else {
        rejected += 1;
      }
    }

    // Helper to insert batches ignoring duplicate eventId errors (11000)
    async function insertDeduped(Model, docs) {
      if (docs.length === 0) return [];
      const cleanDocs = docs.map(({ _autoErrorPayload: _ignore, ...rest }) => rest);
      try {
        await Model.insertMany(cleanDocs, { ordered: false });
        return docs;
      } catch (err) {
        if (err.code === 11000 || err.writeErrors) {
          const writeErrors = Array.isArray(err.writeErrors) ? err.writeErrors : [];
          const nonDup = writeErrors.find((w) => w.code !== 11000);
          if (nonDup) throw err;
          const dupIds = new Set(
            writeErrors
              .map((w) => {
                if (typeof w.index === 'number' && cleanDocs[w.index]) {
                  return cleanDocs[w.index].eventId;
                }
                return w.err?.op?.eventId;
              })
              .filter(Boolean)
          );
          return docs.filter((d) => !dupIds.has(d.eventId));
        }
        throw err;
      }
    }

    const insertedRequests = await insertDeduped(RequestEvent, requestDocs);
    const insertedHealth = await insertDeduped(ServerMetric, healthDocs);
    const insertedDb = await insertDeduped(DbMetric, dbDocs);

    // Only auto-create ErrorLog entries for NEWLY inserted (non-duplicate) 5xx requests
    for (const reqDoc of insertedRequests) {
      if (reqDoc._autoErrorPayload) {
        errorPayloads.push(reqDoc._autoErrorPayload);
      }
    }

    // Atomically deduplicate & upsert grouped errors by fingerprint + event/request receipt.
    // Unique index on IngestedErrorEvent prevents double-counting under non-consecutive
    // retries AND concurrent ingestion requests (zero race condition).
    let processedErrors = 0;
    for (const errItem of errorPayloads) {
      const dedupToken = errItem.requestId || errItem.eventId;
      if (dedupToken) {
        const dedupKey = `${errItem.fingerprint}:${dedupToken}`.slice(0, 200);
        try {
          await IngestedErrorEvent.create({ projectId, dedupKey });
        } catch (dedupErr) {
          if (dedupErr?.code === 11000) {
            continue; // Already counted by an earlier or concurrent batch
          }
          throw dedupErr;
        }
      }

      const updatedErr = await ErrorLog.findOneAndUpdate(
        { projectId, fingerprint: errItem.fingerprint },
        {
          $inc: { occurrences: 1 },
          $set: {
            lastSeen: errItem.timestamp,
            lastRequestId: errItem.requestId,
            statusCode: errItem.statusCode,
            ...(errItem.stackTrace ? { stackTrace: errItem.stackTrace } : {}),
          },
          $setOnInsert: {
            errorType: errItem.errorType,
            message: errItem.message,
            method: errItem.method,
            endpoint: errItem.endpoint,
            firstSeen: errItem.timestamp,
            status: 'unresolved',
          },
        },
        { upsert: true, returnDocument: 'after' }
      );

      if (updatedErr) {
        processedErrors += 1;
        emitToProject(projectId, 'error:new', {
          id: updatedErr._id,
          errorType: updatedErr.errorType,
          message: updatedErr.message,
          endpoint: updatedErr.endpoint,
          method: updatedErr.method,
          statusCode: updatedErr.statusCode,
          occurrences: updatedErr.occurrences,
          lastSeen: updatedErr.lastSeen,
          status: updatedErr.status,
        });
      }
    }

    // Emit newly ingested requests & health snapshots over Socket.IO
    if (insertedRequests.length > 0) {
      for (const reqDoc of insertedRequests.slice(-20)) {
        emitToProject(projectId, 'request:new', {
          id: reqDoc.eventId,
          method: reqDoc.method,
          endpoint: reqDoc.endpoint,
          statusCode: reqDoc.statusCode,
          durationMs: reqDoc.durationMs,
          environment: reqDoc.environment,
          version: reqDoc.version,
          errorFingerprint: reqDoc.errorFingerprint || null,
          timestamp: reqDoc.timestamp,
        });
      }
    }

    if (insertedHealth.length > 0) {
      const latest = insertedHealth[insertedHealth.length - 1];
      emitToProject(projectId, 'health:update', {
        cpuPercent: latest.cpuPercent,
        memoryRssMb: latest.memoryRssMb,
        heapUsedMb: latest.heapUsedMb,
        heapTotalMb: latest.heapTotalMb,
        uptimeSec: latest.uptimeSec,
        eventLoopDelayMs: latest.eventLoopDelayMs,
        timestamp: latest.timestamp,
      });
    }

    return res.status(202).json({
      success: true,
      accepted: insertedRequests.length + insertedHealth.length + insertedDb.length + processedErrors,
      breakdown: {
        requests: insertedRequests.length,
        errors: processedErrors,
        health: insertedHealth.length,
        db: insertedDb.length,
      },
      rejected,
    });
  } catch (error) {
    next(error);
  }
}
