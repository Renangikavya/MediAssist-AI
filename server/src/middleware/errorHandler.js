import { ZodError } from 'zod';

export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      error: {
        message: 'Request validation failed',
        issues: error.issues.map(({ path, message }) => ({ path, message })),
      },
    });
  }

  const prismaStatus = error.code === 'P2002' || error.code === 'P2003' ? 409 : error.code === 'P2025' ? 404 : null;
  const status = prismaStatus
    ?? (Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500);
  const message = error.code === 'P2002'
    ? 'A record with that value already exists'
    : error.code === 'P2003'
      ? 'This record is referenced by other data and cannot be changed'
    : error.code === 'P2025'
      ? 'Record not found'
      : error.message;

  if (status >= 500) {
    console.error(error);
  }

  return res.status(status).json({
    error: {
      message: status === 500 ? 'Internal server error' : message,
    },
  });
};