/**
 * Centralized error-handling middleware for Express.
 * Any route calling next(err) or throwing inside a try/catch lands here.
 */

// 404 handler for routes that do not exist
export function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  res.status(404);
  next(error);
}

// Global Express error handler (must have 4 arguments: err, req, res, next)
export function errorHandler(err, req, res, _next) {
  let statusCode =
    res.statusCode && res.statusCode !== 200
      ? res.statusCode
      : err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';

  // Express body-parser payload limit exceeded
  if (err.type === 'entity.too.large' || statusCode === 413) {
    statusCode = 413;
    message = 'Request payload exceeds the allowed size limit.';
  }

  // Mongoose invalid ObjectId error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
  }

  // Mongoose duplicate key error (e.g., email or unique hash already exists)
  if (err.code === 11000) {
    statusCode = 409;
    message = err.keyPattern?.email
      ? 'An account with this email already exists'
      : 'A record with this unique value already exists';
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join('. ');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Not authorized. Please sign in again.';
  }

  const response = {
    success: false,
    message,
  };

  // Show error stack only during local development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}
