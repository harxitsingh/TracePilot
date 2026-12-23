import crypto from 'node:crypto';
import ApiKey from '../models/ApiKey.js';

export const API_KEY_PREFIX = 'tp_live_';

/**
 * Generates a cryptographically secure API key using Node's native crypto module.
 * Format: tp_live_<64 random hex characters> (256 bits of entropy).
 */
export function generateRawApiKey() {
  const randomSecret = crypto.randomBytes(32).toString('hex');
  return `${API_KEY_PREFIX}${randomSecret}`;
}

/**
 * Computes a deterministic SHA-256 hash of a raw API key.
 * Only this hash is stored in MongoDB — the raw key is shown to the user once.
 */
export function hashApiKey(rawKey) {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

/**
 * Extracts a safe display prefix (e.g., "tp_live_a1b2c3d4") for masked UI lists.
 */
export function getKeyPrefix(rawKey) {
  return rawKey.slice(0, API_KEY_PREFIX.length + 8);
}

/**
 * Reusable API key verification helper prepared for the future Phase 4 monitoring SDK.
 *
 * Security notes:
 * - Never logs the raw API key.
 * - Rejects revoked or malformed keys immediately.
 * - Uses crypto.timingSafeEqual to compare SHA-256 digests safely.
 *
 * @param {string} rawKey - Raw key sent by an Express app header (future Phase 4)
 * @returns {Promise<{ apiKey: object, projectId: object } | null>}
 */
export async function verifyApiKey(rawKey) {
  if (typeof rawKey !== 'string' || !rawKey.startsWith(API_KEY_PREFIX)) {
    return null;
  }

  const expectedLength = API_KEY_PREFIX.length + 64;
  if (rawKey.length !== expectedLength) {
    return null;
  }

  const computedHash = hashApiKey(rawKey);
  const keyDoc = await ApiKey.findOne({ keyHash: computedHash, status: 'active' }).select(
    '+keyHash'
  );

  if (!keyDoc) {
    return null;
  }

  // Constant-time buffer comparison as an extra defense-in-depth check
  const storedBuf = Buffer.from(keyDoc.keyHash, 'hex');
  const computedBuf = Buffer.from(computedHash, 'hex');
  if (storedBuf.length !== computedBuf.length || !crypto.timingSafeEqual(storedBuf, computedBuf)) {
    return null;
  }

  return {
    apiKey: keyDoc.toSafeObject(),
    projectId: keyDoc.projectId,
  };
}
