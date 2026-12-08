const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const AcademicRecord = require('../models/AcademicRecord');
const { getTodayISO } = require('./attendanceController');

/**
 * GET /api/dashboard
 * Returns real-time statistics, recent registrations, and chart data from MongoDB.
 */
async function getDashboardStats(req, res, next) {
  try {
    const todayDate = req.query.date || getTodayISO();

    const [
      totalStudents,
      departments,
      recentStudents,
      todayAttendance,
      departmentAgg,
      attendanceTrendAgg,
      yearAgg,
      academicOverviewAgg,
    ] = await Promise.all([
      Student.countDocuments(),
      Student.distinct('department'),
      Student.find().sort({ createdAt: -1 }).limit(6),
      Attendance.aggregate([
        { $match: { date: todayDate } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Student.aggregate([
        {
          $group: {
            _id: '$department',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Attendance.aggregate([
        {
          $group: {
            _id: '$date',
            present: {
              $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] },
            },
            absent: {
              $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] },
            },
            total: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 10 },
      ]),
      Student.aggregate([
        {
          $group: {
            _id: '$academicYear',
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      AcademicRecord.aggregate([
        {
          $group: {
            _id: null,
            avgPercentage: { $avg: '$percentage' },
            totalRecords: { $sum: 1 },
          },
        },
      ]),
    ]);

    let presentToday = 0;
    let absentToday = 0;
    for (const item of todayAttendance) {
      if (item._id === 'Present') presentToday = item.count;
      if (item._id === 'Absent') absentToday = item.count;
    }

    const markedToday = presentToday + absentToday;
    const attendanceRateToday =
      markedToday > 0 ? Number(((presentToday / markedToday) * 100).toFixed(1)) : 0;

    const attendanceTrend = [...attendanceTrendAgg]
      .reverse()
      .map((item) => ({
        date: item._id,
        present: item.present,
        absent: item.absent,
        total: item.total,
        rate: item.total > 0 ? Number(((item.present / item.total) * 100).toFixed(1)) : 0,
      }));

    const departmentDistribution = departmentAgg.map((d) => ({
      department: d._id || 'Unassigned',
      count: d.count,
    }));

    const yearDistribution = yearAgg.map((y) => ({
      academicYear: y._id || 'Unknown',
      count: y.count,
    }));

    return res.json({
      success: true,
      stats: {
        totalStudents,
        totalDepartments: departments.length,
        presentToday,
        absentToday,
        unmarkedToday: Math.max(0, totalStudents - markedToday),
        attendanceRateToday,
        todayDate,
        avgAcademicPercentage:
          academicOverviewAgg[0] && academicOverviewAgg[0].avgPercentage
            ? Number(academicOverviewAgg[0].avgPercentage.toFixed(1))
            : 0,
      },
      recentStudents,
      departmentDistribution,
      attendanceTrend,
      yearDistribution,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardStats };
