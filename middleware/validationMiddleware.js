const { validationResult } = require('express-validator');

/**
 * Validates request and formats errors
 */
const validate = (req) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return { isValid: true, errors: [], errorMap: {} };
  }

  const errorArray = errors.array();
  const errorMap = {};
  errorArray.forEach((err) => {
    if (!errorMap[err.path]) {
      errorMap[err.path] = err.msg;
    }
  });

  return {
    isValid: false,
    errors: errorArray,
    errorMap,
    firstError: errorArray[0].msg
  };
};

module.exports = {
  validate
};
