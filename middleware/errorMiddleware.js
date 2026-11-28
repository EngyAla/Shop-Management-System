/**
 * Centralized Error Handling Middleware
 */
const errorMiddleware = (err, req, res, next) => {
  console.error('[Error]', err);

  // If response headers already sent, delegate to default Express error handler
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.status || err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';

  // Handle Mongoose CastError (e.g. invalid ObjectId format)
  if (err.name === 'CastError') {
    statusCode = 404;
    message = `Resource not found with specified identifier (${err.value}).`;
  }

  // Handle Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0];
    message = `A record with that ${field || 'value'} already exists.`;
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const errors = Object.values(err.errors).map((e) => e.message);
    message = errors.join(', ');
  }

  // Set HTTP status
  res.status(statusCode);

  // Respond with JSON if requested
  if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
    return res.json({
      error: {
        status: statusCode,
        message: message
      }
    });
  }

  // Otherwise render 500 or appropriate error page
  res.render('errors/500', {
    title: `${statusCode} - Server Error`,
    statusCode: statusCode,
    message: message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : null,
    currentUser: req.user || null
  });
};

module.exports = errorMiddleware;
