const userService = require('../services/userService');
const { validate } = require('../middleware/validationMiddleware');

class UserController {
  /**
   * List all employees
   */
  async index(req, res, next) {
    try {
      const users = await userService.getAllUsers();
      res.render('users/index', {
        title: 'Employee Management',
        users
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Display Create Employee form
   */
  showCreate(req, res) {
    res.render('users/create', {
      title: 'Add New Employee',
      errors: {},
      oldInput: {}
    });
  }

  /**
   * Process Create Employee
   */
  async handleCreate(req, res, next) {
    try {
      const validation = validate(req);
      if (!validation.isValid) {
        return res.render('users/create', {
          title: 'Add New Employee',
          errors: validation.errorMap,
          oldInput: req.body
        });
      }

      const { fullname, username, password, userRole } = req.body;
      await userService.createUser({ fullname, username, password, userRole });

      req.flash('success', `Employee "${fullname}" has been created successfully.`);
      res.redirect('/users');
    } catch (error) {
      return res.render('users/create', {
        title: 'Add New Employee',
        errors: { general: error.message },
        oldInput: req.body
      });
    }
  }

  /**
   * Toggle employee active / inactive state
   */
  async handleToggleActive(req, res, next) {
    try {
      const { id } = req.params;
      const updatedUser = await userService.toggleUserActive(id, req.user._id);

      const statusText = updatedUser.isActive ? 'activated' : 'deactivated';
      req.flash('success', `Employee "${updatedUser.fullname}" has been ${statusText}.`);
      res.redirect('/users');
    } catch (error) {
      req.flash('error', error.message);
      res.redirect('/users');
    }
  }

  /**
   * Reset employee password (Owner only)
   */
  async handleResetPassword(req, res, next) {
    try {
      const validation = validate(req);
      const { id } = req.params;

      if (!validation.isValid) {
        req.flash('error', validation.firstError);
        return res.redirect('/users');
      }

      const { newPassword } = req.body;
      await userService.resetUserPassword(id, newPassword);

      req.flash('success', 'Employee password has been reset successfully.');
      res.redirect('/users');
    } catch (error) {
      req.flash('error', error.message);
      res.redirect('/users');
    }
  }
}

module.exports = new UserController();
