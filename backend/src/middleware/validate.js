const { validationResult } = require('express-validator');

/**
 * Middleware that inspects express-validator results and returns structured 400 errors.
 */
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  const formatted = {};
  for (const err of errors.array()) {
    if (!formatted[err.path]) {
      formatted[err.path] = err.msg;
    }
  }

  return res.status(400).json({
    success: false,
    message: errors.array()[0].msg || 'Validation failed',
    errors: formatted,
  });
}

module.exports = { handleValidation };
