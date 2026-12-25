import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AUTH_COOKIE_NAME } from '../middleware/authMiddleware.js';
import { disconnectUserSockets } from '../services/socket.js';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Builds cookie options for the HTTP-only JWT cookie.
 *
 * Local development (http://localhost):
 *   - secure: false (allows HTTP on localhost)
 *   - sameSite: 'lax' (protects against CSRF while working on localhost ports)
 *
 * Production (HTTPS):
 *   - secure: true (cookie is sent only over HTTPS)
 *   - sameSite: 'strict' (use 'none' only if frontend & API are on different domains)
 */
function getCookieOptions(remember = true) {
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredSameSite = (process.env.COOKIE_SAME_SITE || '').toLowerCase();
  const validSameSite = ['strict', 'lax', 'none'].includes(configuredSameSite)
    ? configuredSameSite
    : isProduction
      ? 'strict'
      : 'lax';

  const options = {
    httpOnly: true, // Prevents JavaScript access to the token (mitigates XSS)
    // SameSite=None requires Secure=true in modern browsers
    secure: isProduction || validSameSite === 'none',
    sameSite: validSameSite,
    path: '/',
  };

  if (remember) {
    options.maxAge = SEVEN_DAYS_MS;
  }

  return options;
}

// Signs a JWT containing only the user's MongoDB ID and tokenVersion (never password or secrets)
function signToken(user) {
  return jwt.sign(
    { id: user._id, tv: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    {
      expiresIn: '7d',
    }
  );
}

// Attaches JWT cookie to the HTTP response
function sendAuthCookie(res, user, remember = true) {
  const token = signToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(remember));
}

/**
 * POST /api/auth/register
 * Creates a new user account, hashes the password via Mongoose pre-save hook,
 * sets an HTTP-only JWT cookie, and returns sanitized user details.
 */
export async function register(req, res, next) {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    if (name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name must be at least 2 characters long.',
      });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({ name, email, password });

    sendAuthCookie(res, user, true);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Validates email & password against MongoDB and sets an HTTP-only JWT cookie.
 */
export async function login(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const remember = req.body.remember !== false;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    // Explicitly include password field because User schema sets select: false
    const user = await User.findOne({ email }).select('+password');

    // Return a generic message so attackers cannot learn whether the email exists
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    sendAuthCookie(res, user, remember);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 * Clears the HTTP-only authentication cookie.
 */
export function logout(req, res) {
  const { maxAge: _maxAge, ...clearOpts } = getCookieOptions(false);
  res.clearCookie(AUTH_COOKIE_NAME, clearOpts);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

/**
 * GET /api/auth/me
 * Protected route returning the currently logged-in user.
 */
export function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
}

/**
 * PUT /api/auth/profile
 * Protected route allowing an authenticated user to update their name.
 */
export async function updateProfile(req, res, next) {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

    if (!name || name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name must be at least 2 characters long.',
      });
    }

    if (name.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Name cannot exceed 80 characters.',
      });
    }

    req.user.name = name;
    await req.user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/auth/change-password
 * Protected route that verifies the current password, saves the new hashed password,
 * updates passwordChangedAt to invalidate all previous JWT sessions, and clears
 * the existing cookie so the user logs back in (or receives a clean session state).
 */
export async function changePassword(req, res, next) {
  try {
    const currentPassword =
      typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    // Increment tokenVersion & set passwordChangedAt so all prior JWTs become invalid immediately
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    // Immediately terminate any open WebSocket connections authenticated with the old session
    disconnectUserSockets(user._id);

    // Clear the current cookie so the user re-authenticates cleanly with the new password
    const { maxAge: _maxAge, ...clearOpts } = getCookieOptions(false);
    res.clearCookie(AUTH_COOKIE_NAME, clearOpts);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please sign in again with your new password.',
    });
  } catch (error) {
    next(error);
  }
}
