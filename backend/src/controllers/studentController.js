const fs = require('fs');
const path = require('path');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const AcademicRecord = require('../models/AcademicRecord');
const { uploadsDir } = require('../middleware/upload');

function removeUploadedFile(photoPath) {
  if (!photoPath || !photoPath.startsWith('/uploads/')) return;
  const filename = path.basename(photoPath);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

function buildStudentQuery({ search, department, academicYear, section }) {
  const query = {};
  if (department && department !== 'All') {
    query.department = department;
  }
  if (academicYear && academicYear !== 'All') {
    query.academicYear = academicYear;
  }
  if (section && section !== 'All') {
    query.section = section.toUpperCase();
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ fullName: regex }, { rollNumber: regex }, { studentId: regex }];
  }
  return query;
}

/**
 * GET /api/students
 */
async function getStudents(req, res, next) {
  try {
    const {
      search = '',
      department = '',
      academicYear = '',
      section = '',
      page = 1,
      limit = 50,
    } = req.query;

    const query = buildStudentQuery({ search, department, academicYear, section });
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [students, total, departments, academicYears, sections] = await Promise.all([
      Student.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Student.countDocuments(query),
      Student.distinct('department'),
      Student.distinct('academicYear'),
      Student.distinct('section'),
    ]);

    return res.json({
      success: true,
      students,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      filterOptions: {
        departments: departments.sort(),
        academicYears: academicYears.sort(),
        sections: sections.sort(),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/students/:id
 */
async function getStudentById(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const [attendanceRecords, academicRecords] = await Promise.all([
      Attendance.find({ student: student._id }).sort({ date: -1 }),
      AcademicRecord.find({ student: student._id }).sort({ semester: 1 }),
    ]);

    const totalDays = attendanceRecords.length;
    const presentDays = attendanceRecords.filter((r) => r.status === 'Present').length;
    const absentDays = totalDays - presentDays;
    const attendancePercentage =
      totalDays > 0 ? Number(((presentDays / totalDays) * 100).toFixed(2)) : 0;

    return res.json({
      success: true,
      student,
      attendanceSummary: {
        totalDays,
        presentDays,
        absentDays,
        percentage: attendancePercentage,
        recentRecords: attendanceRecords.slice(0, 15),
      },
      academicRecords,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/students
 */
async function createStudent(req, res, next) {
  try {
    const payload = { ...req.body };
    const normalizedStudentId = String(payload.studentId || '').trim().toUpperCase();
    const normalizedRollNumber = String(payload.rollNumber || '').trim().toUpperCase();

    const [existingId, existingRoll] = await Promise.all([
      Student.findOne({ studentId: normalizedStudentId }),
      Student.findOne({ rollNumber: normalizedRollNumber }),
    ]);

    if (existingId || existingRoll) {
      if (req.file) {
        removeUploadedFile(`/uploads/${req.file.filename}`);
      }
      const errors = {};
      if (existingId) errors.studentId = 'This Student ID is already assigned to another student.';
      if (existingRoll) errors.rollNumber = 'This Roll Number is already assigned to another student.';

      return res.status(409).json({
        success: false,
        message: existingId
          ? 'Duplicate Student ID detected.'
          : 'Duplicate Roll Number detected.',
        errors,
      });
    }

    if (req.file) {
      payload.profilePhoto = `/uploads/${req.file.filename}`;
    }

    payload.studentId = normalizedStudentId;
    payload.rollNumber = normalizedRollNumber;
    payload.section = String(payload.section || '').trim().toUpperCase();

    const student = await Student.create(payload);
    return res.status(201).json({
      success: true,
      message: 'Student record created successfully.',
      student,
    });
  } catch (err) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(err);
  }
}

/**
 * PUT /api/students/:id
 */
async function updateStudent(req, res, next) {
  try {
    const existing = await Student.findById(req.params.id);
    if (!existing) {
      if (req.file) {
        removeUploadedFile(`/uploads/${req.file.filename}`);
      }
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const payload = { ...req.body };
    const normalizedStudentId = String(payload.studentId || existing.studentId)
      .trim()
      .toUpperCase();
    const normalizedRollNumber = String(payload.rollNumber || existing.rollNumber)
      .trim()
      .toUpperCase();

    const [dupId, dupRoll] = await Promise.all([
      Student.findOne({ studentId: normalizedStudentId, _id: { $ne: existing._id } }),
      Student.findOne({ rollNumber: normalizedRollNumber, _id: { $ne: existing._id } }),
    ]);

    if (dupId || dupRoll) {
      if (req.file) {
        removeUploadedFile(`/uploads/${req.file.filename}`);
      }
      const errors = {};
      if (dupId) errors.studentId = 'Another student already uses this Student ID.';
      if (dupRoll) errors.rollNumber = 'Another student already uses this Roll Number.';
      return res.status(409).json({
        success: false,
        message: dupId ? 'Duplicate Student ID detected.' : 'Duplicate Roll Number detected.',
        errors,
      });
    }

    payload.studentId = normalizedStudentId;
    payload.rollNumber = normalizedRollNumber;
    if (payload.section) {
      payload.section = String(payload.section).trim().toUpperCase();
    }

    if (req.file) {
      removeUploadedFile(existing.profilePhoto);
      payload.profilePhoto = `/uploads/${req.file.filename}`;
    } else if (payload.removePhoto === 'true') {
      removeUploadedFile(existing.profilePhoto);
      payload.profilePhoto = '';
    }
    delete payload.removePhoto;

    const updated = await Student.findByIdAndUpdate(existing._id, payload, {
      new: true,
      runValidators: true,
    });

    return res.json({
      success: true,
      message: 'Student record updated successfully.',
      student: updated,
    });
  } catch (err) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(err);
  }
}

/**
 * DELETE /api/students/:id
 */
async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    removeUploadedFile(student.profilePhoto);

    await Promise.all([
      Attendance.deleteMany({ student: student._id }),
      AcademicRecord.deleteMany({ student: student._id }),
      Student.deleteOne({ _id: student._id }),
    ]);

    return res.json({
      success: true,
      message: 'Student and related records deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  buildStudentQuery,
};
