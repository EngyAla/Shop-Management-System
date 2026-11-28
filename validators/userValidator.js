const { body } = require('express-validator');

const createUserValidator = [
  body('fullname')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ max: 100 })
    .withMessage('Full name cannot exceed 100 characters.'),
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required.')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters.')
    .matches(/^[a-zA-Z0-9_.-]+$/)
    .withMessage('Username can only contain letters, numbers, periods, dashes, and underscores.'),
  body('password')
    .notEmpty()
    .withMessage('Temporary password is required.')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long.'),
  body('userRole')
    .notEmpty()
    .withMessage('User role is required.')
    .isIn(['OWNER', 'ITEM_MANAGER', 'ORDER_MANAGER'])
    .withMessage('Role must be OWNER, ITEM_MANAGER, or ORDER_MANAGER.')
];

const resetPasswordValidator = [
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required.')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long.'),
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Passwords do not match.');
      }
      return true;
    })
];

module.exports = {
  createUserValidator,
  resetPasswordValidator
};
