const { body } = require('express-validator');

const productValidator = [
  body('productName')
    .trim()
    .notEmpty()
    .withMessage('Product name is required.')
    .isLength({ min: 2, max: 150 })
    .withMessage('Product name must be between 2 and 150 characters.'),
  body('price')
    .notEmpty()
    .withMessage('Price is required.')
    .isFloat({ min: 0 })
    .withMessage('Price must be a valid non-negative number.'),
  body('categoryID')
    .notEmpty()
    .withMessage('Category is required.')
    .isMongoId()
    .withMessage('Invalid Category ID.')
];

module.exports = {
  productValidator
};
