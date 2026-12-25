import mongoose from 'mongoose';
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

const ALLOWED_ENVIRONMENTS = ['development', 'staging', 'production'];

/**
 * Validates that a string is a valid MongoDB ObjectId before querying.
 */
export function isValidObjectId(id) {
  return typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id) && mongoose.Types.ObjectId.isValid(id);
}

/**
 * Reusable helper that checks:
 * 1. projectId is a valid MongoDB ObjectId (400)
 * 2. Project exists in MongoDB (404)
 * 3. Authenticated user owns the project (403)
 */
export async function findOwnedProject(projectId, userId, res) {
  if (!isValidObjectId(projectId)) {
    res.status(400).json({
      success: false,
      message: 'Invalid project ID format.',
    });
    return null;
  }

  const project = await Project.findById(projectId);
  if (!project) {
    res.status(404).json({
      success: false,
      message: 'Project not found.',
    });
    return null;
  }

  if (project.ownerId.toString() !== userId.toString()) {
    res.status(403).json({
      success: false,
      message: 'Access denied. You do not own this project.',
    });
    return null;
  }

  return project;
}

/**
 * POST /api/projects
 * Creates a new project owned by the logged-in user.
 */
export async function createProject(req, res, next) {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const environment =
      typeof req.body.environment === 'string'
        ? req.body.environment.trim().toLowerCase()
        : 'development';

    if (!name || name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Project name must be at least 2 characters long.',
      });
    }

    if (name.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Project name cannot exceed 80 characters.',
      });
    }

    if (description.length > 300) {
      return res.status(400).json({
        success: false,
        message: 'Description cannot exceed 300 characters.',
      });
    }

    if (!ALLOWED_ENVIRONMENTS.includes(environment)) {
      return res.status(400).json({
        success: false,
        message: 'Environment must be development, staging, or production.',
      });
    }

    const project = await Project.create({
      ownerId: req.user._id,
      name,
      description,
      environment,
    });

    return res.status(201).json({
      success: true,
      message: 'Project created successfully.',
      project: project.toSafeObject(0),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects
 * Returns only projects owned by the authenticated user, along with active API key counts.
 */
export async function getProjects(req, res, next) {
  try {
    const projects = await Project.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    const projectIds = projects.map((p) => p._id);

    // Count active API keys per project in one simple aggregation
    const counts = projectIds.length
      ? await ApiKey.aggregate([
          { $match: { projectId: { $in: projectIds }, status: 'active' } },
          { $group: { _id: '$projectId', count: { $sum: 1 } } },
        ])
      : [];

    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    return res.status(200).json({
      success: true,
      projects: projects.map((p) => p.toSafeObject(countMap.get(p._id.toString()) || 0)),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/projects/:id
 * Returns a single project after verifying ownership.
 */
export async function getProjectById(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const activeKeyCount = await ApiKey.countDocuments({
      projectId: project._id,
      status: 'active',
    });

    return res.status(200).json({
      success: true,
      project: project.toSafeObject(activeKeyCount),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/projects/:id
 * Updates a project's name, description, or environment after verifying ownership.
 */
export async function updateProject(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    if (req.body.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name || name.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Project name must be at least 2 characters long.',
        });
      }
      if (name.length > 80) {
        return res.status(400).json({
          success: false,
          message: 'Project name cannot exceed 80 characters.',
        });
      }
      project.name = name;
    }

    if (req.body.description !== undefined) {
      const description =
        typeof req.body.description === 'string' ? req.body.description.trim() : '';
      if (description.length > 300) {
        return res.status(400).json({
          success: false,
          message: 'Description cannot exceed 300 characters.',
        });
      }
      project.description = description;
    }

    if (req.body.environment !== undefined) {
      const environment =
        typeof req.body.environment === 'string'
          ? req.body.environment.trim().toLowerCase()
          : '';
      if (!ALLOWED_ENVIRONMENTS.includes(environment)) {
        return res.status(400).json({
          success: false,
          message: 'Environment must be development, staging, or production.',
        });
      }
      project.environment = environment;
    }

    await project.save();

    const activeKeyCount = await ApiKey.countDocuments({
      projectId: project._id,
      status: 'active',
    });

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully.',
      project: project.toSafeObject(activeKeyCount),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/projects/:id
 * Deletes all API keys belonging to the project FIRST so no orphaned active keys remain,
 * then deletes the project itself.
 */
export async function deleteProject(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id, res);
    if (!project) return;

    const [deletedKeysResult] = await Promise.all([
      ApiKey.deleteMany({ projectId: project._id }),
      RequestEvent.deleteMany({ projectId: project._id }),
      ErrorLog.deleteMany({ projectId: project._id }),
      IngestedErrorEvent.deleteMany({ projectId: project._id }),
      ServerMetric.deleteMany({ projectId: project._id }),
      DbMetric.deleteMany({ projectId: project._id }),
      AlertRule.deleteMany({ projectId: project._id }),
      AlertHistory.deleteMany({ projectId: project._id }),
      Deployment.deleteMany({ projectId: project._id }),
    ]);
    await project.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Project and its associated API keys were deleted.',
      deletedProjectId: project._id,
      deletedKeysCount: deletedKeysResult.deletedCount || 0,
    });
  } catch (error) {
    next(error);
  }
}
