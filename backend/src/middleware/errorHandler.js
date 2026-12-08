const multer = require('multer');

/**
 * Centralized Express error handler.
 */
function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Profile photo size cannot exceed 2 MB.'
        : err.message;
    return res.status(400).json({ success: false, message: msg });
  }

  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || {});
    const fieldLabel = duplicateFields[0] || 'record';
    const friendlyMap = {
      studentId: 'A student with this Student ID already exists.',
      rollNumber: 'A student with this Roll Number already exists.',
      email: 'An account with this email already exists.',
    };
    return res.status(409).json({
      success: false,
      message: friendlyMap[fieldLabel] || `Duplicate value for ${fieldLabel}.`,
      errors: {
        [fieldLabel]: friendlyMap[fieldLabel] || `Duplicate ${fieldLabel}`,
      },
    });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [key, val] of Object.entries(err.errors || {})) {
      errors[key] = val.message;
    }
    const firstMsg = Object.values(errors)[0] || 'Validation failed';
    return res.status(400).json({
      success: false,
      message: firstMsg,
      errors,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid record identifier format.',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}

module.exports = { errorHandler };
