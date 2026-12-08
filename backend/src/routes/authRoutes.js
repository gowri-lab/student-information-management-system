const express = require('express');
const { body } = require('express-validator');
const {
  registerAdmin,
  loginAdmin,
  getCurrentAdmin,
  logoutAdmin,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  [
    body('fullName').trim().isLength({ min: 2 }).withMessage('Full name must be at least 2 characters'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('authCode').trim().notEmpty().withMessage('Administrator authorization code is required'),
  ],
  handleValidation,
  registerAdmin
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please provide a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  handleValidation,
  loginAdmin
);

router.get('/me', protect, getCurrentAdmin);
router.post('/logout', protect, logoutAdmin);

module.exports = router;
