const mongoose = require('mongoose');

const subjectMarkSchema = new mongoose.Schema(
  {
    subjectCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    subjectName: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
    },
    marksObtained: {
      type: Number,
      required: [true, 'Marks obtained is required'],
      min: [0, 'Marks obtained cannot be negative'],
    },
    maxMarks: {
      type: Number,
      required: [true, 'Maximum marks is required'],
      min: [1, 'Maximum marks must be at least 1'],
      default: 100,
    },
  },
  { _id: false }
);

function computeGrade(percentage) {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}

const academicRecordSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required'],
    },
    semester: {
      type: String,
      required: [true, 'Semester is required'],
      trim: true,
    },
    academicTerm: {
      type: String,
      trim: true,
      default: '',
    },
    subjects: {
      type: [subjectMarkSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one subject is required',
      },
    },
    totalMarks: {
      type: Number,
      default: 0,
    },
    totalMaxMarks: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    grade: {
      type: String,
      default: 'F',
    },
    resultStatus: {
      type: String,
      enum: ['Pass', 'Fail'],
      default: 'Pass',
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

academicRecordSchema.index({ student: 1, semester: 1 }, { unique: true });

academicRecordSchema.pre('validate', function computeTotals(next) {
  if (!Array.isArray(this.subjects) || this.subjects.length === 0) {
    return next();
  }

  for (const subj of this.subjects) {
    if (subj.marksObtained > subj.maxMarks) {
      const err = new Error(
        `Marks obtained (${subj.marksObtained}) cannot exceed max marks (${subj.maxMarks}) for ${subj.subjectName}`
      );
      err.statusCode = 400;
      return next(err);
    }
  }

  const totalMarks = this.subjects.reduce((sum, s) => sum + Number(s.marksObtained || 0), 0);
  const totalMaxMarks = this.subjects.reduce((sum, s) => sum + Number(s.maxMarks || 0), 0);
  const percentage = totalMaxMarks > 0 ? Number(((totalMarks / totalMaxMarks) * 100).toFixed(2)) : 0;
  const allPassed = this.subjects.every((s) => Number(s.marksObtained) >= Number(s.maxMarks) * 0.35);

  this.totalMarks = totalMarks;
  this.totalMaxMarks = totalMaxMarks;
  this.percentage = percentage;
  this.grade = allPassed ? computeGrade(percentage) : 'F';
  this.resultStatus = allPassed ? 'Pass' : 'Fail';

  next();
});

module.exports = mongoose.model('AcademicRecord', academicRecordSchema);
