/**
 * Centralized Error-Handling Middleware
 *
 * Catches unhandled errors passed via next(err), formats standard JSON responses,
 * and masks internal stack traces in production environments.
 */
export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);

  const errorResponse = {
    success: false,
    message: err.message || 'An unexpected internal server error occurred',
  };

  // Provide stack trace in non-production environments for debugging
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
  }

  res.status(statusCode).json(errorResponse);
};

export default errorHandler;

