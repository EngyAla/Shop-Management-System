/**
 * 404 Not Found Middleware
 */
const notFoundMiddleware = (req, res, next) => {
  res.status(404);
  res.render('errors/404', {
    title: '404 - Page Not Found',
    path: req.originalUrl,
    currentUser: req.user || null
  });
};

module.exports = notFoundMiddleware;
