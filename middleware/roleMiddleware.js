/**
 * Role-Based Access Control (RBAC) middleware
 * Ensures current authenticated user has one of the required roles.
 * Returns 403 Forbidden page if access is denied.
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      req.flash('error', 'Please sign in first.');
      return res.redirect('/signin');
    }

    if (!allowedRoles.includes(req.user.userRole)) {
      res.status(403);
      return res.render('errors/403', {
        title: '403 Forbidden - Access Denied',
        message: `Your account role (${req.user.userRole}) does not have permission to access this resource.`,
        currentUser: req.user
      });
    }

    next();
  };
};

module.exports = requireRole;
