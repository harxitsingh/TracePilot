import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { calculatePercentile, parseTimeRange } from '../utils/analytics.js';
import { isValidObjectId } from '../controllers/projectController.js';
import {
  API_KEY_PREFIX,
  generateRawApiKey,
  hashApiKey,
  getKeyPrefix,
  verifyApiKey,
} from '../utils/apiKey.js';

test('calculatePercentile handles empty and single-item arrays', () => {
  assert.equal(calculatePercentile([], 95), 0);
  assert.equal(calculatePercentile([42], 95), 42);
  assert.equal(calculatePercentile([42], 99), 42);
});

test('calculatePercentile computes exact nearest-rank P50, P95, and P99', () => {
  const values = Array.from({ length: 100 }, (_, i) => i + 1); // 1..100
  assert.equal(calculatePercentile(values, 50), 50);
  assert.equal(calculatePercentile(values, 95), 95);
  assert.equal(calculatePercentile(values, 99), 99);
});

test('calculatePercentile handles small uneven dataset accurately', () => {
  const sorted = [10, 20, 30, 40, 50, 200, 300, 400, 500, 1000];
  assert.equal(calculatePercentile(sorted, 50), 50);
  assert.equal(calculatePercentile(sorted, 90), 500);
  assert.equal(calculatePercentile(sorted, 95), 1000);
  assert.equal(calculatePercentile(sorted, 99), 1000);
});

test('parseTimeRange flags 30d as exceeding 7-day retention', () => {
  assert.equal(parseTimeRange('1h').exceedsRetention, false);
  assert.equal(parseTimeRange('24h').exceedsRetention, false);
  assert.equal(parseTimeRange('7d').exceedsRetention, false);
  const r30 = parseTimeRange('30d');
  assert.equal(r30.exceedsRetention, true);
  assert.equal(r30.retentionDays, 7);
});

test('parseTimeRange safely falls back to 24h on unknown range', () => {
  const res = parseTimeRange('999y');
  assert.equal(res.range, '24h');
  assert.equal(res.exceedsRetention, false);
});

test('generateRawApiKey returns cryptographically unique keys with tp_live_ prefix', () => {
  const k1 = generateRawApiKey();
  const k2 = generateRawApiKey();
  assert.ok(k1.startsWith(API_KEY_PREFIX));
  assert.equal(k1.length, API_KEY_PREFIX.length + 64);
  assert.notEqual(k1, k2);
});

test('hashApiKey returns deterministic SHA-256 hex digest and never matches raw key', () => {
  const raw = generateRawApiKey();
  const expected = crypto.createHash('sha256').update(raw).digest('hex');
  assert.equal(hashApiKey(raw), expected);
  assert.notEqual(hashApiKey(raw), raw);
  assert.equal(getKeyPrefix(raw).length, API_KEY_PREFIX.length + 8);
});

test('verifyApiKey immediately rejects malformed keys without hitting DB', async () => {
  assert.equal(await verifyApiKey(''), null);
  assert.equal(await verifyApiKey(null), null);
  assert.equal(await verifyApiKey('invalid_prefix_123'), null);
  assert.equal(await verifyApiKey('tp_live_too_short'), null);
});

test('isValidObjectId strictly requires 24-hex ObjectId strings', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('123456789012'), false); // 12-char string accepted by loose Mongoose check
  assert.equal(isValidObjectId('not-an-id'), false);
  assert.equal(isValidObjectId(null), false);
  assert.equal(isValidObjectId(''), false);
});

test('calculatePercentile handles large latency outliers accurately', () => {
  const sorted = [10, 12, 15, 18, 20, 22, 24, 25, 28, 30, 5000];
  assert.equal(calculatePercentile(sorted, 50), 22);
  assert.equal(calculatePercentile(sorted, 95), 5000);
  assert.equal(calculatePercentile(sorted, 99), 5000);
});
