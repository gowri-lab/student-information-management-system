import React, { useCallback, useEffect, useState } from 'react';
import {
  FileBarChart2,
  Users,
  Building2,
  CalendarCheck,
  FileSpreadsheet,
  Download,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ACADEMIC_YEARS, DEPARTMENTS, SECTIONS, formatDate, getTodayISO } from '../utils/constants';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('students');
  const toast = useToast();

  // Filters
  const [department, setDepartment] = useState('All');
  const [academicYear, setAcademicYear] = useState('All');
  const [section, setSection] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Report datasets
  const [studentRows, setStudentRows] = useState([]);
  const [departmentRows, setDepartmentRows] = useState([]);
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'students') {
        const { data } = await api.get('/reports/students', {
          params: { department, academicYear, section },
        });
        setStudentRows(data.students || []);
      } else if (activeTab === 'departments') {
        const { data } = await api.get('/reports/departments');
        setDepartmentRows(data.departments || []);
      } else if (activeTab === 'attendance') {
        const { data } = await api.get('/reports/attendance', {
          params: { department, academicYear, section, startDate, endDate },
        });
        setAttendanceRows(data.report || []);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to generate report.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, department, academicYear, section, startDate, endDate, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportExcel = () => {
    if (activeTab === 'students') {
      if (studentRows.length === 0) return toast.error('No student records to export.');
      exportToExcel(
        studentRows.map((s) => ({
          'Student ID': s.studentId,
          'Roll Number': s.rollNumber,
          'Full Name': s.fullName,
          Gender: s.gender,
          'Date of Birth': formatDate(s.dateOfBirth),
          Email: s.email,
          Mobile: s.mobileNumber,
          'Parent Name': s.parentName,
          'Parent Contact': s.parentContact,
          Department: s.department,
          Course: s.course,
          'Academic Year': s.academicYear,
          Section: s.section,
          'Admission Date': formatDate(s.admissionDate),
          Address: s.address,
        })),
        'Students Report',
        `Students_Report_${getTodayISO()}`
      );
      return toast.success('Student information report exported to Excel.');
    }

    if (activeTab === 'departments') {
      if (departmentRows.length === 0) return toast.error('No department data to export.');
      exportToExcel(
        departmentRows.map((d) => ({
          Department: d.department,
          'Total Students': d.totalStudents,
          Male: d.maleCount,
          Female: d.femaleCount,
          Other: d.otherCount,
          Courses: d.courses.join(', '),
          Sections: d.sections.join(', '),
          'Avg Attendance %': `${d.averageAttendance}%`,
        })),
        'Department Report',
        `Department_Report_${getTodayISO()}`
      );
      return toast.success('Department-wise report exported to Excel.');
    }

    if (attendanceRows.length === 0) return toast.error('No attendance records to export.');
    exportToExcel(
      attendanceRows.map((a) => ({
        'Student ID': a.studentId,
        'Roll Number': a.rollNumber,
        'Full Name': a.fullName,
        Department: a.department,
        Course: a.course,
        'Academic Year': a.academicYear,
        Section: a.section,
        'Total Days': a.totalDays,
        'Present Days': a.presentDays,
        'Absent Days': a.absentDays,
        'Attendance %': `${a.percentage}%`,
      })),
      'Attendance Report',
      `Attendance_Report_${getTodayISO()}`
    );
    return toast.success('Attendance report exported to Excel.');
  };

  const handleExportPDF = () => {
    if (activeTab === 'students') {
      if (studentRows.length === 0) return toast.error('No student records to export.');
      exportToPDF({
        title: 'Student Information Report',
        subtitle: `Generated ${new Date().toLocaleString()} · Total Students: ${studentRows.length}`,
        columns: ['ID', 'Roll No', 'Full Name', 'Department', 'Course', 'Year/Sec', 'Mobile', 'Email'],
        rows: studentRows.map((s) => [
          s.studentId,
          s.rollNumber,
          s.fullName,
          s.department,
          s.course,
          `${s.academicYear} / ${s.section}`,
          s.mobileNumber,
          s.email,
        ]),
        fileName: `Students_Report_${getTodayISO()}`,
      });
      return toast.success('Student information report exported to PDF.');
    }

    if (activeTab === 'departments') {
      if (departmentRows.length === 0) return toast.error('No department data to export.');
      exportToPDF({
        title: 'Department-Wise Student Report',
        subtitle: `Generated ${new Date().toLocaleString()} · Departments: ${departmentRows.length}`,
        columns: ['Department', 'Total', 'Male', 'Female', 'Other', 'Courses', 'Avg Attendance'],
        rows: departmentRows.map((d) => [
          d.department,
          d.totalStudents,
          d.maleCount,
          d.femaleCount,
          d.otherCount,
          d.courses.join(', '),
          `${d.averageAttendance}%`,
        ]),
        fileName: `Department_Report_${getTodayISO()}`,
      });
      return toast.success('Department-wise report exported to PDF.');
    }

    if (attendanceRows.length === 0) return toast.error('No attendance records to export.');
    exportToPDF({
      title: 'Attendance Summary Report',
      subtitle: `Generated ${new Date().toLocaleString()}`,
      columns: ['ID', 'Roll No', 'Name', 'Department', 'Year/Sec', 'Total', 'Present', 'Absent', '%'],
      rows: attendanceRows.map((a) => [
        a.studentId,
        a.rollNumber,
        a.fullName,
        a.department,
        `${a.academicYear} / ${a.section}`,
        a.totalDays,
        a.presentDays,
        a.absentDays,
        `${a.percentage}%`,
      ]),
      fileName: `Attendance_Report_${getTodayISO()}`,
    });
    return toast.success('Attendance report exported to PDF.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reports &amp; Data Exports</h2>
          <p className="text-sm text-slate-500">
            Generate student directory, department-wise analytics, and attendance reports in Excel and PDF formats.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={fetchReport} className="btn-secondary py-2 text-xs">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={handleExportExcel} className="btn-secondary py-2 text-xs">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
          <button type="button" onClick={handleExportPDF} className="btn-primary py-2 text-xs">
            <Download className="h-4 w-4" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Report Selector Tabs */}
      <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {[
          { id: 'students', label: 'Student Information Report', icon: Users },
          { id: 'departments', label: 'Department-Wise Report', icon: Building2 },
          { id: 'attendance', label: 'Attendance Report', icon: CalendarCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                active ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filters for Student & Attendance Reports */}
      {activeTab !== 'departments' && (
        <div className="card p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="input-field"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="input-field"
            >
              <option value="All">All Academic Years</option>
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="input-field"
            >
              <option value="All">All Sections</option>
              {SECTIONS.map((s) => (
                <option key={s} value={s}>
                  Section {s}
                </option>
              ))}
            </select>

            {activeTab === 'attendance' && (
              <>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field"
                  aria-label="Start date"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field"
                  aria-label="End date"
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* Report Content */}
      {loading ? (
        <div className="card flex items-center justify-center p-14">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
        </div>
      ) : activeTab === 'students' ? (
        <div className="card overflow-hidden">
          {studentRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Student ID</th>
                    <th className="px-5 py-3">Roll No.</th>
                    <th className="px-5 py-3">Full Name</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Course</th>
                    <th className="px-5 py-3">Year / Sec</th>
                    <th className="px-5 py-3">Mobile</th>
                    <th className="px-5 py-3">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {studentRows.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-3 font-semibold text-blue-700">
                        {s.studentId}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">{s.rollNumber}</td>
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                        {s.fullName}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">{s.department}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">{s.course}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                        {s.academicYear} · Sec {s.section}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                        {s.mobileNumber}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">{s.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              <FileBarChart2 className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              No students match the selected report filters.
            </div>
          )}
        </div>
      ) : activeTab === 'departments' ? (
        <div className="space-y-6">
          {departmentRows.length > 0 && (
            <div className="card p-5">
              <h3 className="mb-4 text-base font-bold text-slate-900">
                Department Enrollment &amp; Gender Breakdown
              </h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentRows} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="totalStudents" name="Total Students" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maleCount" name="Male" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="femaleCount" name="Female" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="card overflow-hidden">
            {departmentRows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3 text-center">Total Students</th>
                      <th className="px-5 py-3 text-center">Male</th>
                      <th className="px-5 py-3 text-center">Female</th>
                      <th className="px-5 py-3 text-center">Other</th>
                      <th className="px-5 py-3">Courses</th>
                      <th className="px-5 py-3 text-center">Avg Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {departmentRows.map((d) => (
                      <tr key={d.department} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-5 py-3 font-semibold text-slate-900">
                          {d.department}
                        </td>
                        <td className="px-5 py-3 text-center font-bold text-blue-700">
                          {d.totalStudents}
                        </td>
                        <td className="px-5 py-3 text-center text-slate-700">{d.maleCount}</td>
                        <td className="px-5 py-3 text-center text-slate-700">{d.femaleCount}</td>
                        <td className="px-5 py-3 text-center text-slate-700">{d.otherCount}</td>
                        <td className="px-5 py-3 text-xs text-slate-600">{d.courses.join(', ')}</td>
                        <td className="px-5 py-3 text-center font-semibold text-emerald-700">
                          {d.averageAttendance}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                No department records available yet.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          {attendanceRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Student ID</th>
                    <th className="px-5 py-3">Roll No.</th>
                    <th className="px-5 py-3">Full Name</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3 text-center">Total Days</th>
                    <th className="px-5 py-3 text-center">Present</th>
                    <th className="px-5 py-3 text-center">Absent</th>
                    <th className="px-5 py-3 text-center">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {attendanceRows.map((a) => (
                    <tr key={a._id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-3 font-semibold text-blue-700">
                        {a.studentId}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">{a.rollNumber}</td>
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                        {a.fullName}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-600">
                        {a.department} · {a.academicYear} ({a.section})
                      </td>
                      <td className="px-5 py-3 text-center font-semibold">{a.totalDays}</td>
                      <td className="px-5 py-3 text-center font-semibold text-emerald-700">
                        {a.presentDays}
                      </td>
                      <td className="px-5 py-3 text-center font-semibold text-rose-700">
                        {a.absentDays}
                      </td>
                      <td className="px-5 py-3 text-center font-bold text-slate-900">
                        {a.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              No attendance data matches the selected filters.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
