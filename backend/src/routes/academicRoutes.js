const express = require('express');
const { body } = require('express-validator');
const {
  getAcademicRecords,
  getStudentAcademics,
  createAcademicRecord,
  updateAcademicRecord,
  deleteAcademicRecord,
} = require('../controllers/academicController');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

const academicValidation = [
  body('semester').trim().notEmpty().withMessage('Semester is required'),
  body('subjects').isArray({ min: 1 }).withMessage('At least one subject is required'),
  body('subjects.*.subjectName').trim().notEmpty().withMessage('Each subject must have a name'),
  body('subjects.*.marksObtained')
    .isFloat({ min: 0 })
    .withMessage('Marks obtained must be a non-negative number'),
  body('subjects.*.maxMarks')
    .isFloat({ min: 1 })
    .withMessage('Maximum marks must be at least 1'),
];

router.use(protect);

router.get('/', getAcademicRecords);
router.get('/student/:studentId', getStudentAcademics);
router.post(
  '/',
  [body('studentId').notEmpty().withMessage('Student selection is required'), ...academicValidation],
  handleValidation,
  createAcademicRecord
);
router.put('/:id', academicValidation, handleValidation, updateAcademicRecord);
router.delete('/:id', deleteAcademicRecord);

module.exports = router;
