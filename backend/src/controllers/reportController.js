const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const { buildStudentQuery } = require('./studentController');

/**
 * GET /api/reports/students
 * Generates filtered student directory report.
 */
async function getStudentReport(req, res, next) {
  try {
    const query = buildStudentQuery(req.query);
    const students = await Student.find(query).sort({ department: 1, rollNumber: 1 });

    return res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      totalCount: students.length,
      students,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/reports/departments
 * Generates department-wise student distribution and attendance summary report.
 */
async function getDepartmentReport(_req, res, next) {
  try {
    const [deptStudents, attendanceByStudent] = await Promise.all([
      Student.aggregate([
        {
          $group: {
            _id: '$department',
            totalStudents: { $sum: 1 },
            maleCount: { $sum: { $cond: [{ $eq: ['$gender', 'Male'] }, 1, 0] } },
            femaleCount: { $sum: { $cond: [{ $eq: ['$gender', 'Female'] }, 1, 0] } },
            otherCount: { $sum: { $cond: [{ $eq: ['$gender', 'Other'] }, 1, 0] } },
            courses: { $addToSet: '$course' },
            sections: { $addToSet: '$section' },
            studentIds: { $push: '$_id' },
          },
        },
        { $sort: { totalStudents: -1, _id: 1 } },
      ]),
      Attendance.aggregate([
        {
          $group: {
            _id: '$student',
            totalDays: { $sum: 1 },
            presentDays: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const attMap = new Map(attendanceByStudent.map((a) => [String(a._id), a]));

    const departments = deptStudents.map((dept) => {
      let totalAttDays = 0;
      let totalPresentDays = 0;
      for (const sid of dept.studentIds) {
        const rec = attMap.get(String(sid));
        if (rec) {
          totalAttDays += rec.totalDays;
          totalPresentDays += rec.presentDays;
        }
      }
      const averageAttendance =
        totalAttDays > 0 ? Number(((totalPresentDays / totalAttDays) * 100).toFixed(2)) : 0;

      return {
        department: dept._id || 'Unassigned',
        totalStudents: dept.totalStudents,
        maleCount: dept.maleCount,
        femaleCount: dept.femaleCount,
        otherCount: dept.otherCount,
        courses: dept.courses.sort(),
        sections: dept.sections.sort(),
        averageAttendance,
      };
    });

    return res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      departments,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/reports/attendance
 * Generates student-wise attendance report with optional date range & student filters.
 */
async function getAttendanceReport(req, res, next) {
  try {
    const { startDate, endDate, department, academicYear, section, search } = req.query;
    const studentQuery = buildStudentQuery({ search, department, academicYear, section });
    const students = await Student.find(studentQuery).sort({ department: 1, rollNumber: 1 });

    const matchStage = {
      student: { $in: students.map((s) => s._id) },
    };
    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = startDate;
      if (endDate) matchStage.date.$lte = endDate;
    }

    const agg = await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$student',
          totalDays: { $sum: 1 },
          presentDays: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
          absentDays: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
        },
      },
    ]);

    const aggMap = new Map(agg.map((a) => [String(a._id), a]));

    const report = students.map((student) => {
      const stat = aggMap.get(String(student._id)) || {
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
      };
      const percentage =
        stat.totalDays > 0 ? Number(((stat.presentDays / stat.totalDays) * 100).toFixed(2)) : 0;

      return {
        _id: student._id,
        studentId: student.studentId,
        fullName: student.fullName,
        rollNumber: student.rollNumber,
        department: student.department,
        course: student.course,
        academicYear: student.academicYear,
        section: student.section,
        totalDays: stat.totalDays,
        presentDays: stat.presentDays,
        absentDays: stat.absentDays,
        percentage,
      };
    });

    return res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      report,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStudentReport,
  getDepartmentReport,
  getAttendanceReport,
};
