import ApiKey from '../models/ApiKey.js';
import { findOwnedProject, isValidObjectId } from './projectController.js';
import { generateRawApiKey, hashApiKey, getKeyPrefix } from '../utils/apiKey.js';

/**
 * POST /api/projects/:id/keys
 * Generates a cryptographically secure API key, stores ONLY its SHA-256 hash
 * in MongoDB, and returns the raw key ONCE inside this response.
 *
 * Security note: Never log the raw key anywhere!
 */
export async function createApiKey(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'API key name must be at least 2 characters long.',
      });
    }

    if (name.length > 60) {
      return res.status(400).json({
        success: false,
        message: 'API key name cannot exceed 60 characters.',
      });
    }

    const rawKey = generateRawApiKey();
    const keyHash = hashApiKey(rawKey);
    const keyPrefix = getKeyPrefix(rawKey);

    const apiKeyDoc = await ApiKey.create({
      projectId: project._id,
      name,
      keyHash,
      keyPrefix,
      status: 'active',
    });

    return res.status(201).json({
      success: true,
      message: 'API key generated. Copy it now — it will not be shown again.',
      apiKey: apiKeyDoc.toSafeObject(),
      secretKey: rawKey, // Displayed ONCE to the user
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id/keys
 * Lists masked API key metadata for a project owned by the logged-in user.
 * Never returns keyHash or raw API keys.
 */
export async function listApiKeys(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const keys = await ApiKey.find({ projectId: project._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      apiKeys: keys.map((key) => key.toSafeObject()),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/projects/:id/keys/:keyId/revoke
 * Revokes an API key belonging to an owned project. Revoked keys remain invalid permanently.
 */
export async function revokeApiKey(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { keyId } = req.params;
    if (!isValidObjectId(keyId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid API key ID format.',
      });
    }

    // Confirm the requested key belongs specifically to THIS project
    const keyDoc = await ApiKey.findOne({ _id: keyId, projectId: project._id });
    if (!keyDoc) {
      return res.status(404).json({
        success: false,
        message: 'API key not found in this project.',
      });
    }

    if (keyDoc.status === 'revoked') {
      return res.status(400).json({
        success: false,
        message: 'This API key is already revoked.',
      });
    }

    keyDoc.status = 'revoked';
    keyDoc.revokedAt = new Date();
    await keyDoc.save();

    return res.status(200).json({
      success: true,
      message: 'API key revoked successfully.',
      apiKey: keyDoc.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/projects/:id/keys/:keyId/regenerate
 * Safely rotates an API key:
 * 1. Verifies ownership and that the key belongs to this project.
 * 2. Inserts the NEW active key first (so failure never drops the user's current key).
 * 3. Marks the PREVIOUS key as revoked. If that fails, removes the newly created key.
 */
export async function regenerateApiKey(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const { keyId } = req.params;
    if (!isValidObjectId(keyId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid API key ID format.',
      });
    }

    const oldKey = await ApiKey.findOne({ _id: keyId, projectId: project._id });
    if (!oldKey) {
      return res.status(404).json({
        success: false,
        message: 'API key not found in this project.',
      });
    }

    if (oldKey.status === 'revoked') {
      return res.status(400).json({
        success: false,
        message: 'Revoked keys cannot be regenerated. Generate a new API key instead.',
      });
    }

    const newRawKey = generateRawApiKey();
    const newKeyDoc = await ApiKey.create({
      projectId: project._id,
      name: oldKey.name,
      keyHash: hashApiKey(newRawKey),
      keyPrefix: getKeyPrefix(newRawKey),
      status: 'active',
    });

    try {
      oldKey.status = 'revoked';
      oldKey.revokedAt = new Date();
      await oldKey.save();
    } catch (revokeError) {
      // Roll back the new key if revoking the previous key fails
      await newKeyDoc.deleteOne();
      throw revokeError;
    }

    return res.status(201).json({
      success: true,
      message: 'API key regenerated. The previous key is now revoked — copy the new key once.',
      apiKey: newKeyDoc.toSafeObject(),
      revokedKey: oldKey.toSafeObject(),
      secretKey: newRawKey, // Displayed ONCE to the user
    });
  } catch (error) {
    next(error);
  }
}
