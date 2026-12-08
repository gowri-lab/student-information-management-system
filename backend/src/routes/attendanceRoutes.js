const express = require('express');
const {
  getDailyAttendanceSheet,
  saveDailyAttendance,
  getAttendanceHistory,
  getAttendanceSummary,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/daily', getDailyAttendanceSheet);
router.post('/daily', saveDailyAttendance);
router.get('/history', getAttendanceHistory);
router.get('/summary', getAttendanceSummary);

module.exports = router;
