import AppError from '../utils/AppError.js';

// 404 for any route that doesn't exist.
export const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// Global error handler. Every error in the app ends up here
// (Express 5 forwards errors from async handlers automatically).
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Mongoose: invalid ObjectId or wrong type
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  // Mongoose: schema validation failed
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // MongoDB: unique index violation (e.g. email already registered)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'Value';
    message = `${field} already exists`;
  }

  // JWT problems
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token, please log in again';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired, please log in again';
  }

  // Body parser: malformed JSON or body too large
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON body';
  }
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  }

  const isDev = process.env.NODE_ENV === 'development';

  if (statusCode >= 500) {
    console.error(err);
    // Don't expose internal details in production.
    if (!isDev) message = 'Something went wrong';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(isDev && statusCode >= 500 && { stack: err.stack }),
  });
};
