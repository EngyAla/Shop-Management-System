const authService = require('../services/authService');
const { validate } = require('../middleware/validationMiddleware');

class AuthController {
  /**
   * Display Sign In form
   */
  showSignin(req, res) {
    const deactivatedParam = req.query.deactivated;
    let message = null;
    if (deactivatedParam) {
      message = 'Your account has been deactivated. Please contact the shop owner.';
    }

    res.render('auth/signin', {
      title: 'Sign In - Shop Management',
      layout: false, // Signin uses a clean standalone page
      error: message || req.flash('error'),
      success: req.flash('success'),
      oldInput: {}
    });
  }

  /**
   * Process Sign In
   */
  async handleSignin(req, res, next) {
    try {
      const validation = validate(req);
      if (!validation.isValid) {
        return res.render('auth/signin', {
          title: 'Sign In - Shop Management',
          layout: false,
          error: validation.firstError,
          success: null,
          oldInput: { username: req.body.username }
        });
      }

      const { username, password } = req.body;
      const user = await authService.authenticateUser(username, password);

      // Regenerate session to prevent session fixation attacks
      req.session.regenerate((err) => {
        if (err) return next(err);

        req.session.userId = user._id.toString();
        req.session.userRole = user.userRole;

        req.flash('success', `Welcome back, ${user.fullname}!`);
        res.redirect('/dashboard');
      });
    } catch (error) {
      return res.render('auth/signin', {
        title: 'Sign In - Shop Management',
        layout: false,
        error: error.message,
        success: null,
        oldInput: { username: req.body.username }
      });
    }
  }

  /**
   * Process Sign Out
   */
  handleSignout(req, res, next) {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie('connect.sid');
      res.redirect('/signin');
    });
  }

  /**
   * Display Change Password form
   */
  showChangePassword(req, res) {
    res.render('auth/change-password', {
      title: 'Change Password',
      errors: {},
      oldInput: {}
    });
  }

  /**
   * Process Change Password
   */
  async handleChangePassword(req, res, next) {
    try {
      const validation = validate(req);
      if (!validation.isValid) {
        return res.render('auth/change-password', {
          title: 'Change Password',
          errors: validation.errorMap,
          oldInput: req.body
        });
      }

      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.user._id, currentPassword, newPassword);

      req.flash('success', 'Your password has been changed successfully.');
      res.redirect('/dashboard');
    } catch (error) {
      return res.render('auth/change-password', {
        title: 'Change Password',
        errors: { currentPassword: error.message },
        oldInput: req.body
      });
    }
  }
}

module.exports = new AuthController();
