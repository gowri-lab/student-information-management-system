const express = require('express');
const { body } = require('express-validator');
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');
const { protect } = require('../middleware/auth');
const { uploadPhoto } = require('../middleware/upload');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

const studentValidationRules = [
  body('studentId').trim().notEmpty().withMessage('Student ID is required'),
  body('fullName').trim().isLength({ min: 2 }).withMessage('Full name must be at least 2 characters'),
  body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
  body('dateOfBirth').isISO8601().withMessage('Valid date of birth is required'),
  body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Gender must be Male, Female, or Other'),
  body('email').trim().isEmail().withMessage('Valid email address is required'),
  body('mobileNumber')
    .trim()
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Valid mobile number is required (7-20 digits)'),
  body('parentName').trim().notEmpty().withMessage('Parent/Guardian name is required'),
  body('parentContact')
    .trim()
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Valid parent contact number is required (7-20 digits)'),
  body('address').trim().notEmpty().withMessage('Address is required'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('course').trim().notEmpty().withMessage('Course is required'),
  body('academicYear').trim().notEmpty().withMessage('Academic year is required'),
  body('section').trim().notEmpty().withMessage('Section is required'),
  body('admissionDate').isISO8601().withMessage('Valid admission date is required'),
];

router.use(protect);

router.get('/', getStudents);
router.get('/:id', getStudentById);
router.post('/', uploadPhoto.single('profilePhoto'), studentValidationRules, handleValidation, createStudent);
router.put('/:id', uploadPhoto.single('profilePhoto'), studentValidationRules, handleValidation, updateStudent);
router.delete('/:id', deleteStudent);

module.exports = router;
