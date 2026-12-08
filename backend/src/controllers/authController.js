const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

function signToken(admin) {
  const secret = process.env.JWT_SECRET || 'sims_dev_fallback_secret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: admin._id, role: admin.role }, secret, { expiresIn });
}

function serializeAdmin(admin) {
  return {
    id: admin._id,
    fullName: admin.fullName,
    email: admin.email,
    designation: admin.designation,
    role: admin.role,
    createdAt: admin.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Registers an authorized administrator using the ADMIN_AUTH_CODE.
 */
async function registerAdmin(req, res, next) {
  try {
    const { fullName, email, password, designation, authCode } = req.body;
    const expectedCode = process.env.ADMIN_AUTH_CODE || 'SIMS-ADMIN-2026';

    if (!authCode || authCode.trim() !== expectedCode) {
      return res.status(403).json({
        success: false,
        message: 'Invalid administrator authorization code.',
        errors: { authCode: 'Invalid administrator authorization code.' },
      });
    }

    const existing = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An administrator account with this email already exists.',
        errors: { email: 'Email is already registered.' },
      });
    }

    const adminCount = await Admin.countDocuments();
    const admin = await Admin.create({
      fullName,
      email,
      password,
      designation: designation || 'System Administrator',
      role: adminCount === 0 ? 'superadmin' : 'admin',
    });

    const token = signToken(admin);
    return res.status(201).json({
      success: true,
      message: 'Administrator registered successfully.',
      token,
      admin: serializeAdmin(admin),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function loginAdmin(req, res, next) {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    const token = signToken(admin);
    return res.json({
      success: true,
      message: 'Logged in successfully.',
      token,
      admin: serializeAdmin(admin),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 */
async function getCurrentAdmin(req, res) {
  return res.json({
    success: true,
    admin: serializeAdmin(req.admin),
  });
}

/**
 * POST /api/auth/logout
 */
async function logoutAdmin(_req, res) {
  return res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

module.exports = {
  registerAdmin,
  loginAdmin,
  getCurrentAdmin,
  logoutAdmin,
};
