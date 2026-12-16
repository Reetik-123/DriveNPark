/**
 * Route Not Found (404) Handler Middleware
 *
 * Catches all requests that do not match any defined Express route
 * and forwards a structured 404 error to the centralized error handler.
 */
export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Resource not found - ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export default notFoundHandler;

