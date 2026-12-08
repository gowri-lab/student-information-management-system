const AcademicRecord = require('../models/AcademicRecord');
const Student = require('../models/Student');
const { buildStudentQuery } = require('./studentController');

/**
 * GET /api/academics
 */
async function getAcademicRecords(req, res, next) {
  try {
    const { studentId, semester, department, academicYear, section, search } = req.query;
    const studentQuery = buildStudentQuery({ search, department, academicYear, section });
    const hasStudentFilters = Object.keys(studentQuery).length > 0;

    const query = {};
    if (studentId) {
      query.student = studentId;
    } else if (hasStudentFilters) {
      const matchedStudents = await Student.find(studentQuery).select('_id');
      query.student = { $in: matchedStudents.map((s) => s._id) };
    }

    if (semester && semester !== 'All') {
      query.semester = semester;
    }

    const records = await AcademicRecord.find(query)
      .populate('student', 'studentId fullName rollNumber department course academicYear section profilePhoto')
      .sort({ updatedAt: -1 });

    const validRecords = records.filter((r) => Boolean(r.student));
    return res.json({
      success: true,
      records: validRecords,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/academics/student/:studentId
 */
async function getStudentAcademics(req, res, next) {
  try {
    const student = await Student.findById(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const records = await AcademicRecord.find({ student: student._id }).sort({ semester: 1 });
    const totalSemesters = records.length;
    const cumulativeMarks = records.reduce((sum, r) => sum + r.totalMarks, 0);
    const cumulativeMax = records.reduce((sum, r) => sum + r.totalMaxMarks, 0);
    const overallPercentage =
      cumulativeMax > 0 ? Number(((cumulativeMarks / cumulativeMax) * 100).toFixed(2)) : 0;

    return res.json({
      success: true,
      student,
      records,
      overview: {
        totalSemesters,
        cumulativeMarks,
        cumulativeMax,
        overallPercentage,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/academics
 */
async function createAcademicRecord(req, res, next) {
  try {
    const { studentId, semester, academicTerm, subjects, remarks } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Selected student not found.' });
    }

    const existing = await AcademicRecord.findOne({ student: student._id, semester: semester.trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Results for ${semester} already exist for ${student.fullName}. Edit the existing record instead.`,
      });
    }

    const record = await AcademicRecord.create({
      student: student._id,
      semester: semester.trim(),
      academicTerm: (academicTerm || '').trim(),
      subjects,
      remarks: (remarks || '').trim(),
    });

    const populated = await AcademicRecord.findById(record._id).populate(
      'student',
      'studentId fullName rollNumber department course academicYear section profilePhoto'
    );

    return res.status(201).json({
      success: true,
      message: 'Academic performance record saved successfully.',
      record: populated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/academics/:id
 */
async function updateAcademicRecord(req, res, next) {
  try {
    const record = await AcademicRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Academic record not found.' });
    }

    const { semester, academicTerm, subjects, remarks } = req.body;
    if (semester && semester.trim() !== record.semester) {
      const duplicate = await AcademicRecord.findOne({
        student: record.student,
        semester: semester.trim(),
        _id: { $ne: record._id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `Another record for ${semester} already exists for this student.`,
        });
      }
      record.semester = semester.trim();
    }

    if (academicTerm !== undefined) record.academicTerm = academicTerm.trim();
    if (remarks !== undefined) record.remarks = remarks.trim();
    if (Array.isArray(subjects)) record.subjects = subjects;

    await record.save();

    const populated = await AcademicRecord.findById(record._id).populate(
      'student',
      'studentId fullName rollNumber department course academicYear section profilePhoto'
    );

    return res.json({
      success: true,
      message: 'Academic record updated successfully.',
      record: populated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/academics/:id
 */
async function deleteAcademicRecord(req, res, next) {
  try {
    const deleted = await AcademicRecord.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Academic record not found.' });
    }
    return res.json({
      success: true,
      message: 'Academic record deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAcademicRecords,
  getStudentAcademics,
  createAcademicRecord,
  updateAcademicRecord,
  deleteAcademicRecord,
};
