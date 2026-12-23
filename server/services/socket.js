import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Project from '../models/Project.js';
import { AUTH_COOKIE_NAME } from '../middleware/authMiddleware.js';

let ioInstance = null;

// Parse Cookie header safely without extra libraries
function parseCookies(header = '') {
  const result = {};
  if (!header) return result;
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    result[key] = decodeURIComponent(val);
  });
  return result;
}

/**
 * Initializes Socket.IO on the shared HTTP server.
 *
 * Security:
 * - Authenticates every socket connection using the exact same HTTP-only JWT cookie.
 * - Verifies passwordChangedAt to reject invalidated sessions.
 * - Verifies project ownership before allowing a socket to join `project:<id>`.
 * - Leaves any previous `project:*` room when switching projects.
 */
export function initSocketIO(httpServer, clientUrl) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  // Authenticate socket handshake using the HTTP-only JWT cookie
  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token = cookies[AUTH_COOKIE_NAME];
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error('User not found'));
      }

      if (user.passwordChangedAt) {
        const changedSec = Math.floor(user.passwordChangedAt.getTime() / 1000);
        if (decoded.iat < changedSec) {
          return next(new Error('Session invalidated by password change'));
        }
      }

      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid or expired session'));
    }
  });

  ioInstance.on('connection', (socket) => {
    // Subscribe to a project's live room only after ownership verification
    socket.on('project:join', async (projectId, callback) => {
      try {
        if (!projectId || typeof projectId !== 'string') {
          if (typeof callback === 'function') callback({ ok: false, message: 'Invalid project ID' });
          return;
        }

        const project = await Project.findOne({
          _id: projectId,
          ownerId: socket.user._id,
        }).select('_id');

        if (!project) {
          if (typeof callback === 'function') {
            callback({ ok: false, message: 'Access denied to this project room' });
          }
          return;
        }

        // Leave previous project rooms so events never bleed across projects
        for (const room of socket.rooms) {
          if (room.startsWith('project:')) {
            socket.leave(room);
          }
        }

        socket.join(`project:${project._id.toString()}`);
        if (typeof callback === 'function') callback({ ok: true });
      } catch {
        if (typeof callback === 'function') callback({ ok: false, message: 'Unable to join room' });
      }
    });

    socket.on('project:leave', (projectId) => {
      if (typeof projectId === 'string') {
        socket.leave(`project:${projectId}`);
      }
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitToProject(projectId, eventName, payload) {
  if (!ioInstance || !projectId) return;
  ioInstance.to(`project:${projectId.toString()}`).emit(eventName, payload);
}
