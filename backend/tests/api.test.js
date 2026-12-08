const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.ADMIN_AUTH_CODE = 'SIMS-TEST-CODE';

const app = require('../src/app');
const Admin = require('../src/models/Admin');
const Student = require('../src/models/Student');
const Attendance = require('../src/models/Attendance');
const AcademicRecord = require('../src/models/AcademicRecord');

let mongoServer;

const sampleStudentPayload = {
  studentId: 'STU-2026-001',
  fullName: 'Aarav Sharma',
  rollNumber: 'CS26-101',
  dateOfBirth: '2006-05-14',
  gender: 'Male',
  email: 'aarav.sharma@college.edu',
  mobileNumber: '+1 555-200-1001',
  parentName: 'Rajesh Sharma',
  parentContact: '+1 555-200-9001',
  address: '42 University Avenue, Boston, MA',
  department: 'Computer Science',
  course: 'B.Tech',
  academicYear: '1st Year',
  section: 'A',
  admissionDate: '2026-08-01',
};

describe('SIMS Backend Integration Tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      Admin.deleteMany({}),
      Student.deleteMany({}),
      Attendance.deleteMany({}),
      AcademicRecord.deleteMany({}),
    ]);
  });

  async function registerAndLoginAdmin() {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Dr. Elena Vance',
      email: 'elena@sims.edu',
      password: 'Password123',
      designation: 'Registrar',
      authCode: 'SIMS-TEST-CODE',
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    return res.body.token;
  }

  it('rejects unauthenticated access to protected routes and invalid auth codes', async () => {
    const unauth = await request(app).get('/api/students');
    assert.equal(unauth.status, 401);

    const badReg = await request(app).post('/api/auth/register').send({
      fullName: 'Unauthorized User',
      email: 'bad@sims.edu',
      password: 'Password123',
      authCode: 'WRONG-CODE',
    });
    assert.equal(badReg.status, 403);
  });

  it('registers, logs in, verifies /me, and logs out an admin', async () => {
    const token = await registerAndLoginAdmin();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.admin.email, 'elena@sims.edu');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'elena@sims.edu',
      password: 'Password123',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(logoutRes.status, 200);
  });

  it('creates, searches, filters, updates, prevents duplicates, and deletes students', async () => {
    const token = await registerAndLoginAdmin();

    const createRes = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleStudentPayload);
    assert.equal(createRes.status, 201);
    const createdId = createRes.body.student._id;

    // Prevent duplicate Student ID
    const dupIdRes = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...sampleStudentPayload, rollNumber: 'CS26-999' });
    assert.equal(dupIdRes.status, 409);

    // Prevent duplicate Roll Number
    const dupRollRes = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...sampleStudentPayload, studentId: 'STU-2026-999' });
    assert.equal(dupRollRes.status, 409);

    // Search & filter
    const searchRes = await request(app)
      .get('/api/students?search=CS26-101&department=Computer+Science&academicYear=1st+Year&section=A')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.students.length, 1);

    // Update student
    const updateRes = await request(app)
      .put(`/api/students/${createdId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ...sampleStudentPayload, section: 'B' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.student.section, 'B');

    // Delete student
    const deleteRes = await request(app)
      .delete(`/api/students/${createdId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(deleteRes.status, 200);
  });

  it('records attendance, computes percentage, saves academic marks, and powers dashboard & reports', async () => {
    const token = await registerAndLoginAdmin();

    const stu1Res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleStudentPayload);
    const stu1 = stu1Res.body.student;

    const stu2Res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...sampleStudentPayload,
        studentId: 'STU-2026-002',
        rollNumber: 'EC26-102',
        fullName: 'Priya Verma',
        email: 'priya@college.edu',
        department: 'Electronics & Communication',
        gender: 'Female',
      });
    const stu2 = stu2Res.body.student;

    // Record 2 days of attendance
    const day1 = await request(app)
      .post('/api/attendance/daily')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-06',
        records: [
          { studentId: stu1._id, status: 'Present' },
          { studentId: stu2._id, status: 'Absent' },
        ],
      });
    assert.equal(day1.status, 200);

    const day2 = await request(app)
      .post('/api/attendance/daily')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-07',
        records: [
          { studentId: stu1._id, status: 'Present' },
          { studentId: stu2._id, status: 'Present' },
        ],
      });
    assert.equal(day2.status, 200);

    const summaryRes = await request(app)
      .get('/api/attendance/summary')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(summaryRes.status, 200);
    const s1Summary = summaryRes.body.summary.find((x) => x.student._id === stu1._id);
    const s2Summary = summaryRes.body.summary.find((x) => x.student._id === stu2._id);
    assert.equal(s1Summary.percentage, 100);
    assert.equal(s2Summary.percentage, 50);

    // Academic marks
    const acadRes = await request(app)
      .post('/api/academics')
      .set('Authorization', `Bearer ${token}`)
      .send({
        studentId: stu1._id,
        semester: 'Semester 1',
        academicTerm: 'Fall 2026',
        subjects: [
          { subjectCode: 'CS101', subjectName: 'Programming', marksObtained: 92, maxMarks: 100 },
          { subjectCode: 'MA101', subjectName: 'Calculus', marksObtained: 84, maxMarks: 100 },
        ],
      });
    assert.equal(acadRes.status, 201);
    assert.equal(acadRes.body.record.totalMarks, 176);
    assert.equal(acadRes.body.record.percentage, 88);
    assert.equal(acadRes.body.record.grade, 'A');
    assert.equal(acadRes.body.record.resultStatus, 'Pass');

    // Dashboard
    const dashRes = await request(app)
      .get('/api/dashboard?date=2026-12-07')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.stats.totalStudents, 2);
    assert.equal(dashRes.body.stats.totalDepartments, 2);
    assert.equal(dashRes.body.stats.presentToday, 2);
    assert.equal(dashRes.body.stats.absentToday, 0);

    // Reports
    const deptRep = await request(app)
      .get('/api/reports/departments')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(deptRep.status, 200);
    assert.equal(deptRep.body.departments.length, 2);

    const studRep = await request(app)
      .get('/api/reports/students?department=Computer+Science')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(studRep.status, 200);
    assert.equal(studRep.body.students.length, 1);

    const attRep = await request(app)
      .get('/api/reports/attendance?startDate=2026-12-01&endDate=2026-12-31')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(attRep.status, 200);
    assert.equal(attRep.body.report.length, 2);

    // Daily attendance sheet & history
    const dailySheet = await request(app)
      .get('/api/attendance/daily?date=2026-12-07')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(dailySheet.status, 200);
    assert.equal(dailySheet.body.summary.presentCount, 2);

    const historyRes = await request(app)
      .get('/api/attendance/history?status=Absent')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.records.length, 1);

    // Student full profile
    const profileRes = await request(app)
      .get(`/api/students/${stu1._id}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.attendanceSummary.percentage, 100);
    assert.equal(profileRes.body.academicRecords.length, 1);
  });

  it('handles profile photo uploads, academic updates/deletes, and validation rules', async () => {
    const token = await registerAndLoginAdmin();

    // 1x1 PNG buffer
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );

    const uploadRes = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .field('studentId', sampleStudentPayload.studentId)
      .field('fullName', sampleStudentPayload.fullName)
      .field('rollNumber', sampleStudentPayload.rollNumber)
      .field('dateOfBirth', sampleStudentPayload.dateOfBirth)
      .field('gender', sampleStudentPayload.gender)
      .field('email', sampleStudentPayload.email)
      .field('mobileNumber', sampleStudentPayload.mobileNumber)
      .field('parentName', sampleStudentPayload.parentName)
      .field('parentContact', sampleStudentPayload.parentContact)
      .field('address', sampleStudentPayload.address)
      .field('department', sampleStudentPayload.department)
      .field('course', sampleStudentPayload.course)
      .field('academicYear', sampleStudentPayload.academicYear)
      .field('section', sampleStudentPayload.section)
      .field('admissionDate', sampleStudentPayload.admissionDate)
      .attach('profilePhoto', pngBuffer, { filename: 'avatar.png', contentType: 'image/png' });

    assert.equal(uploadRes.status, 201);
    assert.ok(uploadRes.body.student.profilePhoto.startsWith('/uploads/student-'));

    const staticRes = await request(app).get(uploadRes.body.student.profilePhoto);
    assert.equal(staticRes.status, 200);

    // Academic marks validation + update + delete
    const studentId = uploadRes.body.student._id;
    const invalidMarks = await request(app)
      .post('/api/academics')
      .set('Authorization', `Bearer ${token}`)
      .send({
        studentId,
        semester: 'Semester 1',
        subjects: [{ subjectName: 'Math', marksObtained: 120, maxMarks: 100 }],
      });
    assert.equal(invalidMarks.status, 400);

    const createdAcad = await request(app)
      .post('/api/academics')
      .set('Authorization', `Bearer ${token}`)
      .send({
        studentId,
        semester: 'Semester 1',
        subjects: [{ subjectCode: 'CS101', subjectName: 'Algorithms', marksObtained: 75, maxMarks: 100 }],
      });
    assert.equal(createdAcad.status, 201);

    const dupSem = await request(app)
      .post('/api/academics')
      .set('Authorization', `Bearer ${token}`)
      .send({
        studentId,
        semester: 'Semester 1',
        subjects: [{ subjectName: 'Algorithms', marksObtained: 80, maxMarks: 100 }],
      });
    assert.equal(dupSem.status, 409);

    const updatedAcad = await request(app)
      .put(`/api/academics/${createdAcad.body.record._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        semester: 'Semester 1',
        subjects: [{ subjectCode: 'CS101', subjectName: 'Algorithms', marksObtained: 95, maxMarks: 100 }],
      });
    assert.equal(updatedAcad.status, 200);
    assert.equal(updatedAcad.body.record.grade, 'A+');

    const deletedAcad = await request(app)
      .delete(`/api/academics/${createdAcad.body.record._id}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(deletedAcad.status, 200);

    // Cleanup student (also deletes uploaded file)
    const delStudent = await request(app)
      .delete(`/api/students/${studentId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delStudent.status, 200);
  });
});
