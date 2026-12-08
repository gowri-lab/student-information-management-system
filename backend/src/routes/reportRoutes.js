const express = require('express');
const {
  getStudentReport,
  getDepartmentReport,
  getAttendanceReport,
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/students', getStudentReport);
router.get('/departments', getDepartmentReport);
router.get('/attendance', getAttendanceReport);

module.exports = router;
