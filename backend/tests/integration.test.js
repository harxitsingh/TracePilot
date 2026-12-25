/**
 * TracePilot Database-Dependent Integration Test Suite
 * ----------------------------------------------------
 * Tests live HTTP auth, RBAC/project isolation, API key lifecycle,
 * telemetry ingestion validation, atomic non-consecutive & concurrent
 * error deduplication, health newest-120 ordering, alert evaluation,
 * deployment comparisons, and Socket.IO authorization/revocation.
 *
 * Usage (requires running TracePilot server backed by MongoDB Atlas):
 *   Set-Location "d:\2026\TracePilot\backend"
 *   npm run test:integration
 *
 * All temporary accounts, projects, API keys, and telemetry created by
 * this suite are cleaned up in the `after` hook.
 */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import User from '../models/User.js';
import Project from '../models/Project.js';
import ApiKey from '../models/ApiKey.js';
import RequestEvent from '../models/RequestEvent.js';
import ErrorLog from '../models/ErrorLog.js';
import IngestedErrorEvent from '../models/IngestedErrorEvent.js';
import ServerMetric from '../models/ServerMetric.js';
import DbMetric from '../models/DbMetric.js';
import AlertRule from '../models/AlertRule.js';
import AlertHistory from '../models/AlertHistory.js';
import Deployment from '../models/Deployment.js';
import { evaluateSingleRule } from '../services/alertEvaluator.js';

const { io: socketClient } = require('../../frontend/node_modules/socket.io-client');

const BASE_URL = (process.env.TEST_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const SOCKET_URL = BASE_URL;
const RUN_ID = crypto.randomBytes(4).toString('hex');

const userA = {
  name: `Audit User A ${RUN_ID}`,
  email: `tp_audit_a_${RUN_ID}@example.com`,
  password: `PassA_${RUN_ID}!9`,
  cookie: '',
  id: '',
  projectId: '',
  apiKey: '',
  apiKeyId: '',
};

const userB = {
  name: `Audit User B ${RUN_ID}`,
  email: `tp_audit_b_${RUN_ID}@example.com`,
  password: `PassB_${RUN_ID}!9`,
  cookie: '',
  id: '',
  projectId: '',
};

function extractCookie(res) {
  const setCookie = res.headers.getSetCookie?.() || [];
  const raw = setCookie.find((c) => c.startsWith('tracepilot_token='));
  return raw ? raw.split(';')[0] : '';
}

async function api(method, urlPath, { cookie = '', body, headers = {} } = {}) {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data, cookie: extractCookie(res), headers: res.headers };
}

before(async () => {
  // Confirm server is reachable
  const health = await api('GET', '/api/health');
  assert.equal(health.status, 200, `Expected TracePilot server on ${BASE_URL}`);
  assert.equal(health.data?.status, 'ok');

  // Connect Mongoose directly for cleanup & unit-level DB assertions
  assert.ok(process.env.MONGO_URI, 'MONGO_URI is required for integration tests');
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'tracepilot' });
});

after(async () => {
  // Remove only temporary records created during this test run
  const projectIds = [userA.projectId, userB.projectId].filter(Boolean);
  if (projectIds.length > 0) {
    await Promise.all([
      ApiKey.deleteMany({ projectId: { $in: projectIds } }),
      RequestEvent.deleteMany({ projectId: { $in: projectIds } }),
      ErrorLog.deleteMany({ projectId: { $in: projectIds } }),
      IngestedErrorEvent.deleteMany({ projectId: { $in: projectIds } }),
      ServerMetric.deleteMany({ projectId: { $in: projectIds } }),
      DbMetric.deleteMany({ projectId: { $in: projectIds } }),
      AlertRule.deleteMany({ projectId: { $in: projectIds } }),
      AlertHistory.deleteMany({ projectId: { $in: projectIds } }),
      Deployment.deleteMany({ projectId: { $in: projectIds } }),
      Project.deleteMany({ _id: { $in: projectIds } }),
    ]);
  }
  await User.deleteMany({ email: { $in: [userA.email, userB.email] } });
  await mongoose.disconnect();
});

test('1. HTTP registration, security headers, duplicate email, invalid login, and /me', async () => {
  const regA = await api('POST', '/api/auth/register', {
    body: { name: userA.name, email: userA.email, password: userA.password },
  });
  assert.equal(regA.status, 201);
  assert.ok(regA.cookie.startsWith('tracepilot_token='));
  assert.equal(regA.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(regA.headers.get('x-frame-options'), 'DENY');
  assert.equal(regA.data.user.password, undefined);
  userA.cookie = regA.cookie;
  userA.id = regA.data.user.id;

  const dup = await api('POST', '/api/auth/register', {
    body: { name: userA.name, email: userA.email, password: userA.password },
  });
  assert.equal(dup.status, 409);

  const badLogin = await api('POST', '/api/auth/login', {
    body: { email: userA.email, password: 'WrongPassword123' },
  });
  assert.equal(badLogin.status, 401);

  const regB = await api('POST', '/api/auth/register', {
    body: { name: userB.name, email: userB.email, password: userB.password },
  });
  assert.equal(regB.status, 201);
  userB.cookie = regB.cookie;
  userB.id = regB.data.user.id;

  const meA = await api('GET', '/api/auth/me', { cookie: userA.cookie });
  assert.equal(meA.status, 200);
  assert.equal(meA.data.user.email, userA.email);

  const noAuth = await api('GET', '/api/auth/me');
  assert.equal(noAuth.status, 401);

  // CSRF origin rejection
  const csrfBlocked = await api('POST', '/api/projects', {
    cookie: userA.cookie,
    headers: { Origin: 'https://evil.example.com' },
    body: { name: 'Blocked' },
  });
  assert.equal(csrfBlocked.status, 403);
});

test('2. Project CRUD, API key lifecycle, and cross-account 403 isolation', async () => {
  const projA = await api('POST', '/api/projects', {
    cookie: userA.cookie,
    body: { name: `Audit Project A ${RUN_ID}`, environment: 'development' },
  });
  assert.equal(projA.status, 201);
  userA.projectId = projA.data.project.id;

  const projB = await api('POST', '/api/projects', {
    cookie: userB.cookie,
    body: { name: `Audit Project B ${RUN_ID}`, environment: 'development' },
  });
  assert.equal(projB.status, 201);
  userB.projectId = projB.data.project.id;

  // Generate API key for Project A
  const keyRes = await api('POST', `/api/projects/${userA.projectId}/keys`, {
    cookie: userA.cookie,
    body: { name: 'Integration Key' },
  });
  assert.equal(keyRes.status, 201);
  assert.ok(keyRes.data.secretKey.startsWith('tp_live_'));
  assert.equal(keyRes.data.apiKey.keyHash, undefined);
  userA.apiKey = keyRes.data.secretKey;
  userA.apiKeyId = keyRes.data.apiKey.id;

  // List keys must never expose raw key or hash
  const listRes = await api('GET', `/api/projects/${userA.projectId}/keys`, {
    cookie: userA.cookie,
  });
  assert.equal(listRes.status, 200);
  assert.equal(listRes.data.apiKeys[0].keyHash, undefined);
  assert.ok(!JSON.stringify(listRes.data).includes(userA.apiKey));

  // Cross-account isolation checks (User B accessing User A's project)
  for (const [method, path] of [
    ['GET', `/api/projects/${userA.projectId}`],
    ['PUT', `/api/projects/${userA.projectId}`],
    ['DELETE', `/api/projects/${userA.projectId}`],
    ['GET', `/api/projects/${userA.projectId}/keys`],
    ['GET', `/api/projects/${userA.projectId}/overview`],
    ['GET', `/api/projects/${userA.projectId}/requests`],
    ['GET', `/api/projects/${userA.projectId}/errors`],
    ['GET', `/api/projects/${userA.projectId}/health`],
    ['GET', `/api/projects/${userA.projectId}/database`],
    ['GET', `/api/projects/${userA.projectId}/alerts`],
    ['GET', `/api/projects/${userA.projectId}/deployments`],
  ]) {
    const res = await api(method, path, {
      cookie: userB.cookie,
      body: method === 'PUT' ? { name: 'Hijacked' } : undefined,
    });
    assert.equal(res.status, 403, `Expected 403 for User B ${method} ${path}, got ${res.status}`);
  }

  // Strict 24-hex invalid ObjectId check
  const invalidId = await api('GET', '/api/projects/123456789012', { cookie: userA.cookie });
  assert.equal(invalidId.status, 400);
});

test('3. Ingestion validation, projectId spoofing prevention, and atomic error dedup', async () => {
  // Invalid key & empty batch
  const badKey = await api('POST', '/api/ingest/events', {
    headers: { 'x-tracepilot-key': 'tp_live_' + '0'.repeat(64) },
    body: { events: [{ type: 'request', method: 'GET', endpoint: '/x', statusCode: 200, durationMs: 5 }] },
  });
  assert.equal(badKey.status, 401);

  const emptyBatch = await api('POST', '/api/ingest/events', {
    headers: { 'x-tracepilot-key': userA.apiKey },
    body: { events: [] },
  });
  assert.equal(emptyBatch.status, 400);

  // Oversized batch (>100)
  const bigBatch = await api('POST', '/api/ingest/events', {
    headers: { 'x-tracepilot-key': userA.apiKey },
    body: { events: Array.from({ length: 101 }, () => ({ type: 'request' })) },
  });
  assert.equal(bigBatch.status, 400);

  // Project ID spoofing attempt must still land in Project A
  const spoofEventId = `req_spoof_${RUN_ID}`;
  const spoofRes = await api('POST', '/api/ingest/events', {
    headers: { 'x-tracepilot-key': userA.apiKey },
    body: {
      events: [
        {
          eventId: spoofEventId,
          projectId: userB.projectId, // Attempted spoof
          type: 'request',
          method: 'GET',
          endpoint: '/api/orders/507f1f77bcf86cd799439011?secret=hide',
          statusCode: 200,
          durationMs: 25,
          timestamp: new Date().toISOString(),
        },
        {
          eventId: 'bad_evt',
          type: 'request',
          method: 'INVALID',
          statusCode: 999,
          durationMs: -5,
        },
      ],
    },
  });
  assert.equal(spoofRes.status, 202);
  assert.equal(spoofRes.data.breakdown.requests, 1);
  assert.equal(spoofRes.data.rejected, 1);

  const inB = await RequestEvent.findOne({ projectId: userB.projectId, eventId: spoofEventId });
  assert.equal(inB, null);
  const inA = await RequestEvent.findOne({ projectId: userA.projectId, eventId: spoofEventId });
  assert.ok(inA);
  assert.equal(inA.endpoint, '/api/orders/:id');

  // Non-consecutive retry + concurrent ingestion error deduplication
  const errR1 = `req_err_r1_${RUN_ID}`;
  const errR2 = `req_err_r2_${RUN_ID}`;
  const makeErrBatch = (reqId, evtId) => ({
    events: [
      {
        eventId: reqId,
        type: 'request',
        method: 'GET',
        endpoint: '/api/fail',
        statusCode: 500,
        durationMs: 40,
        errorType: 'TestBoomError',
        errorMessage: 'Simulated boom',
        errorCaptured: true,
        timestamp: new Date().toISOString(),
      },
      {
        eventId: evtId,
        type: 'error',
        requestId: reqId,
        method: 'GET',
        endpoint: '/api/fail',
        statusCode: 500,
        errorType: 'TestBoomError',
        message: 'Simulated boom',
        timestamp: new Date().toISOString(),
      },
    ],
  });

  // Send R1 concurrently 3 times — only 1 should increment ErrorLog!
  await Promise.all([
    api('POST', '/api/ingest/events', { headers: { 'x-tracepilot-key': userA.apiKey }, body: makeErrBatch(errR1, `err_1_${RUN_ID}`) }),
    api('POST', '/api/ingest/events', { headers: { 'x-tracepilot-key': userA.apiKey }, body: makeErrBatch(errR1, `err_1_${RUN_ID}`) }),
    api('POST', '/api/ingest/events', { headers: { 'x-tracepilot-key': userA.apiKey }, body: makeErrBatch(errR1, `err_1_${RUN_ID}`) }),
  ]);
  // Send distinct R2
  await api('POST', '/api/ingest/events', { headers: { 'x-tracepilot-key': userA.apiKey }, body: makeErrBatch(errR2, `err_2_${RUN_ID}`) });
  // Non-consecutive delayed retry of R1 AFTER R2
  await api('POST', '/api/ingest/events', { headers: { 'x-tracepilot-key': userA.apiKey }, body: makeErrBatch(errR1, `err_1_${RUN_ID}`) });

  const errLog = await ErrorLog.findOne({ projectId: userA.projectId, errorType: 'TestBoomError' }).lean();
  assert.ok(errLog, 'Expected grouped ErrorLog entry');
  assert.equal(errLog.occurrences, 2, `Expected exactly 2 occurrences (R1 + R2), got ${errLog.occurrences}`);

  // Invalid error status update rejected with 400
  const badStatus = await api('PATCH', `/api/projects/${userA.projectId}/errors/${errLog._id}/status`, {
    cookie: userA.cookie,
    body: { status: 'invalid_state' },
  });
  assert.equal(badStatus.status, 400);
});

test('4. getServerHealth returns newest 120 snapshots (online, not oldest 120)', async () => {
  const baseMs = Date.now() - 40 * 60 * 1000;
  const docs = Array.from({ length: 130 }, (_, i) => ({
    eventId: `hlth_batch_${RUN_ID}_${i}`,
    projectId: userA.projectId,
    cpuPercent: 10 + (i % 50),
    memoryRssMb: 60 + i * 0.5,
    heapUsedMb: 30,
    heapTotalMb: 50,
    uptimeSec: i * 15,
    eventLoopDelayMs: 5,
    timestamp: new Date(baseMs + i * ((40 * 60 * 1000) / 130)),
  }));
  await ServerMetric.insertMany(docs);

  const res = await api('GET', `/api/projects/${userA.projectId}/health?range=1h`, {
    cookie: userA.cookie,
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.timeline.length, 120);
  assert.equal(res.data.status, 'online');
  assert.equal(res.data.latest.memoryRssMb, 60 + 129 * 0.5);
});

test('5. Alert evaluation respects minSamples, triggers once, and honors cooldown', async () => {
  const rule = await AlertRule.create({
    projectId: userA.projectId,
    name: `Err Alert ${RUN_ID}`,
    type: 'error_rate',
    threshold: 10,
    windowMinutes: 60,
    minSamples: 2,
    cooldownMinutes: 15,
    enabled: true,
  });

  const first = await evaluateSingleRule(rule);
  assert.ok(first, 'Expected alert rule to trigger (2/3 = 66.7% > 10%)');

  const second = await evaluateSingleRule(rule);
  assert.equal(second, null, 'Expected cooldown to suppress duplicate alert');

  // Update alert validation rejects negative threshold
  const badAlert = await api('PUT', `/api/projects/${userA.projectId}/alerts/${rule._id}`, {
    cookie: userA.cookie,
    body: { threshold: -5 },
  });
  assert.equal(badAlert.status, 400);
});

test('6. Socket.IO auth, cross-project room rejection, and password-change disconnect', async () => {
  // Unauthenticated socket rejected
  await new Promise((resolve) => {
    const s = socketClient(SOCKET_URL, { transports: ['websocket'], reconnection: false });
    s.on('connect_error', (err) => {
      assert.ok(err.message);
      s.close();
      resolve();
    });
    s.on('connect', () => {
      s.close();
      assert.fail('Unauthenticated socket should not connect');
    });
  });

  // User B socket rejected from User A's project room
  const sockB = socketClient(SOCKET_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: { Cookie: userB.cookie },
  });
  await new Promise((resolve, reject) => {
    sockB.on('connect', resolve);
    sockB.on('connect_error', reject);
  });
  const joinResB = await new Promise((resolve) => {
    sockB.emit('project:join', userA.projectId, resolve);
  });
  assert.equal(joinResB.ok, false);
  sockB.close();

  // User A connects, joins own room, then changes password -> socket must disconnect & old JWT fail
  const sockA = socketClient(SOCKET_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: { Cookie: userA.cookie },
  });
  await new Promise((resolve, reject) => {
    sockA.on('connect', resolve);
    sockA.on('connect_error', reject);
  });
  const joinResA = await new Promise((resolve) => {
    sockA.emit('project:join', userA.projectId, resolve);
  });
  assert.equal(joinResA.ok, true);

  const disconnectedPromise = new Promise((resolve) => {
    sockA.on('disconnect', resolve);
  });

  const newPassword = `NewPassA_${RUN_ID}!9`;
  const chg = await api('PUT', '/api/auth/change-password', {
    cookie: userA.cookie,
    body: { currentPassword: userA.password, newPassword },
  });
  assert.equal(chg.status, 200);

  await disconnectedPromise;

  // Immediate reuse of old JWT cookie must return 401 (tokenVersion check — no sub-second race!)
  const oldMe = await api('GET', '/api/auth/me', { cookie: userA.cookie });
  assert.equal(oldMe.status, 401);

  // Re-login with new password works immediately even in the same second
  const relogin = await api('POST', '/api/auth/login', {
    body: { email: userA.email, password: newPassword },
  });
  assert.equal(relogin.status, 200);
  userA.cookie = relogin.cookie;
  userA.password = newPassword;

  // Revoke API key -> ingestion must immediately reject with 401
  const revoke = await api('PATCH', `/api/projects/${userA.projectId}/keys/${userA.apiKeyId}/revoke`, {
    cookie: userA.cookie,
  });
  assert.equal(revoke.status, 200);

  const revokedIngest = await api('POST', '/api/ingest/events', {
    headers: { 'x-tracepilot-key': userA.apiKey },
    body: { events: [{ type: 'request', method: 'GET', endpoint: '/after', statusCode: 200, durationMs: 5 }] },
  });
  assert.equal(revokedIngest.status, 401);
});

test('7. Deployment marker creation, equal-window comparison, and deletion', async () => {
  const depRes = await api('POST', `/api/projects/${userA.projectId}/deployments`, {
    cookie: userA.cookie,
    body: { version: 'v1.2.3-audit', commitHash: 'abc1234', windowMinutes: 60 },
  });
  assert.equal(depRes.status, 201);
  const depId = depRes.data.deployment.id;

  const cmp = await api('GET', `/api/projects/${userA.projectId}/deployments/${depId}/compare`, {
    cookie: userA.cookie,
  });
  assert.equal(cmp.status, 200);
  assert.equal(cmp.data.insufficientData, true);
  assert.ok(cmp.data.note.toLowerCase().includes('do not prove'));

  const del = await api('DELETE', `/api/projects/${userA.projectId}/deployments/${depId}`, {
    cookie: userA.cookie,
  });
  assert.equal(del.status, 200);
});
