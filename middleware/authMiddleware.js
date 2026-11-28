const User = require('../models/User');

/**
 * Ensures user is authenticated and account is currently active.
 * Revalidates user against the database to immediately block deactivated accounts.
 */
const requireAuth = async (req, res, next) => {
  try {
    if (!req.session || !req.session.userId) {
      if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
        return res.status(401).json({ message: 'Authentication required' });
      }
      req.flash('error', 'Please sign in to access this page.');
      return res.redirect('/signin');
    }

    const user = await User.findById(req.session.userId);

    if (!user) {
      req.session.destroy(() => {
        res.redirect('/signin');
      });
      return;
    }

    if (!user.isActive) {
      req.session.destroy(() => {
        // Since session is destroyed, redirect to signin with query param or recreate flash after redirect
        res.redirect('/signin?deactivated=1');
      });
      return;
    }

    req.user = user;
    res.locals.currentUser = user;
    res.locals.currentPath = req.baseUrl + req.path;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Redirects already logged-in users away from signin page
 */
const redirectIfAuth = (req, res, next) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  next();
};

module.exports = {
  requireAuth,
  redirectIfAuth
};
