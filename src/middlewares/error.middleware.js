import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';

export function notFoundMiddleware(req, res) {
  res.status(404).json({ success: false, error: { message: `Route not found: ${req.method} ${req.originalUrl}` } });
}

export function errorMiddleware(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: { message: err.message, details: err.details },
    });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({ success: false, error: { message: err.message } });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ success: false, error: { message: `${field} already in use` } });
  }

  console.error('[unhandled error]', err);
  res.status(500).json({
    success: false,
    error: {
      message: 'Internal server error',
      ...(env.nodeEnv !== 'production' ? { stack: err?.stack } : {}),
    },
  });
}
