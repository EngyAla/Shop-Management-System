const { body } = require('express-validator');

const createOrderValidator = [
  body('customerName')
    .trim()
    .notEmpty()
    .withMessage('Customer name is required.')
    .isLength({ max: 100 })
    .withMessage('Customer name cannot exceed 100 characters.'),
  body('customerPhone')
    .trim()
    .notEmpty()
    .withMessage('Customer phone number is required.')
    .isLength({ min: 5, max: 30 })
    .withMessage('Customer phone number must be between 5 and 30 characters.'),
  body('customerAddress')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Customer address cannot exceed 300 characters.')
];

const updateOrderStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Order status is required.')
    .isIn(['Pending', 'In Progress', 'Completed'])
    .withMessage('Status must be Pending, In Progress, or Completed.')
];

module.exports = {
  createOrderValidator,
  updateOrderStatusValidator
};
