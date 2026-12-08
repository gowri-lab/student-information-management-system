const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const { buildStudentQuery } = require('./studentController');

function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * GET /api/attendance/daily
 * Lists all matching students with their attendance status for a given date.
 */
async function getDailyAttendanceSheet(req, res, next) {
  try {
    const date = req.query.date || getTodayISO();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'Date must be in YYYY-MM-DD format.',
      });
    }

    const studentQuery = buildStudentQuery(req.query);
    const students = await Student.find(studentQuery).sort({ rollNumber: 1 });
    const studentIds = students.map((s) => s._id);

    const existingRecords = await Attendance.find({
      date,
      student: { $in: studentIds },
    });

    const statusMap = new Map();
    for (const rec of existingRecords) {
      statusMap.set(String(rec.student), {
        status: rec.status,
        remarks: rec.remarks || '',
        attendanceId: rec._id,
      });
    }

    const sheet = students.map((s) => {
      const entry = statusMap.get(String(s._id));
      return {
        student: s,
        status: entry ? entry.status : 'Unmarked',
        remarks: entry ? entry.remarks : '',
        attendanceId: entry ? entry.attendanceId : null,
      };
    });

    const presentCount = sheet.filter((item) => item.status === 'Present').length;
    const absentCount = sheet.filter((item) => item.status === 'Absent').length;

    return res.json({
      success: true,
      date,
      summary: {
        totalStudents: sheet.length,
        presentCount,
        absentCount,
        unmarkedCount: sheet.length - presentCount - absentCount,
      },
      sheet,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/attendance/daily
 * Bulk saves or updates daily attendance for a list of students on a specific date.
 */
async function saveDailyAttendance(req, res, next) {
  try {
    const { date, records } = req.body;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'A valid date (YYYY-MM-DD) is required.',
      });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one student attendance entry is required.',
      });
    }

    const validStudentIds = new Set(
      (await Student.find({ _id: { $in: records.map((r) => r.studentId) } }).select('_id')).map(
        (s) => String(s._id)
      )
    );

    const ops = [];
    for (const entry of records) {
      if (!validStudentIds.has(String(entry.studentId))) {
        return res.status(400).json({
          success: false,
          message: `Invalid student reference: ${entry.studentId}`,
        });
      }
      if (!['Present', 'Absent'].includes(entry.status)) {
        return res.status(400).json({
          success: false,
          message: 'Attendance status must be Present or Absent.',
        });
      }

      ops.push({
        updateOne: {
          filter: { student: entry.studentId, date },
          update: {
            $set: {
              status: entry.status,
              remarks: String(entry.remarks || '').trim(),
              markedBy: req.admin._id,
            },
          },
          upsert: true,
        },
      });
    }

    await Attendance.bulkWrite(ops);

    return res.json({
      success: true,
      message: `Attendance saved for ${ops.length} student(s) on ${date}.`,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/attendance/history
 */
async function getAttendanceHistory(req, res, next) {
  try {
    const {
      studentId,
      startDate,
      endDate,
      status,
      department,
      academicYear,
      section,
      search,
      limit = 200,
    } = req.query;

    const studentQuery = buildStudentQuery({ search, department, academicYear, section });
    const hasStudentFilters = Object.keys(studentQuery).length > 0;

    const attendanceQuery = {};
    if (studentId) {
      attendanceQuery.student = studentId;
    } else if (hasStudentFilters) {
      const matchedStudents = await Student.find(studentQuery).select('_id');
      attendanceQuery.student = { $in: matchedStudents.map((s) => s._id) };
    }

    if (startDate || endDate) {
      attendanceQuery.date = {};
      if (startDate) attendanceQuery.date.$gte = startDate;
      if (endDate) attendanceQuery.date.$lte = endDate;
    }

    if (status && ['Present', 'Absent'].includes(status)) {
      attendanceQuery.status = status;
    }

    const records = await Attendance.find(attendanceQuery)
      .populate('student', 'studentId fullName rollNumber department course academicYear section profilePhoto')
      .sort({ date: -1, updatedAt: -1 })
      .limit(Math.min(500, Math.max(1, parseInt(limit, 10) || 200)));

    const filteredRecords = records.filter((r) => Boolean(r.student));
    const presentCount = filteredRecords.filter((r) => r.status === 'Present').length;
    const totalCount = filteredRecords.length;

    return res.json({
      success: true,
      records: filteredRecords,
      summary: {
        totalRecords: totalCount,
        presentCount,
        absentCount: totalCount - presentCount,
        percentage: totalCount > 0 ? Number(((presentCount / totalCount) * 100).toFixed(2)) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/attendance/summary
 * Computes per-student attendance counts and percentage.
 */
async function getAttendanceSummary(req, res, next) {
  try {
    const { startDate, endDate, department, academicYear, section, search } = req.query;
    const studentQuery = buildStudentQuery({ search, department, academicYear, section });
    const students = await Student.find(studentQuery).sort({ rollNumber: 1 });

    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date.$gte = startDate;
      if (endDate) dateFilter.date.$lte = endDate;
    }

    const aggregated = await Attendance.aggregate([
      {
        $match: {
          student: { $in: students.map((s) => s._id) },
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: '$student',
          totalDays: { $sum: 1 },
          presentDays: {
            $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] },
          },
          absentDays: {
            $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] },
          },
        },
      },
    ]);

    const statsMap = new Map(aggregated.map((a) => [String(a._id), a]));

    const summary = students.map((s) => {
      const stat = statsMap.get(String(s._id)) || {
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
      };
      const percentage =
        stat.totalDays > 0 ? Number(((stat.presentDays / stat.totalDays) * 100).toFixed(2)) : 0;

      return {
        student: s,
        totalDays: stat.totalDays,
        presentDays: stat.presentDays,
        absentDays: stat.absentDays,
        percentage,
      };
    });

    return res.json({
      success: true,
      summary,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDailyAttendanceSheet,
  saveDailyAttendance,
  getAttendanceHistory,
  getAttendanceSummary,
  getTodayISO,
};
