import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const AUTH_COOKIE_NAME = 'tracepilot_token';

/**
 * Protects private routes by verifying the JWT stored inside the HTTP-only cookie.
 *
 * Flow:
 * 1. Read token from req.cookies.tracepilot_token
 * 2. Verify token signature and expiration using JWT_SECRET
 * 3. Load the user from MongoDB (password is excluded by schema select: false)
 * 4. Check if the user changed their password AFTER this token was issued
 * 5. Attach user document to req.user and call next()
 */
export async function protect(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account not found. Please log in again.',
      });
    }

    // Invalidate tokens issued before password change (tokenVersion handles sub-second changes reliably)
    if ((decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        message: 'Password was recently changed. Please log in again.',
      });
    }
    if (user.passwordChangedAt) {
      const changedTimestampSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (decoded.iat < changedTimestampSeconds) {
        return res.status(401).json({
          success: false,
          message: 'Password was recently changed. Please log in again.',
        });
      }
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.',
    });
  }
}

/**
 * Lightweight CSRF protection for state-changing requests (POST, PUT, PATCH, DELETE).
 *
 * When a browser sends a cross-site request, it includes the Origin header.
 * We verify that any present Origin header matches our allowed CLIENT_URL.
 * Non-browser API clients (curl/Postman) without an Origin header are allowed
 * in local testing; production cookies also enforce SameSite protection.
 */
export function verifyOrigin(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const normalizedOrigin = origin.replace(/\/$/, '');

  if (normalizedOrigin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: 'Request blocked by origin security policy.',
    });
  }

  next();
}
