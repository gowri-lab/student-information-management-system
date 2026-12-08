import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Save,
  History,
  BarChart3,
  Search,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import { ACADEMIC_YEARS, DEPARTMENTS, SECTIONS, getTodayISO } from '../utils/constants';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';

export default function AttendancePage() {
  const [activeTab, setActiveTab] = useState('daily');
  const toast = useToast();

  // Shared filters
  const [department, setDepartment] = useState('All');
  const [academicYear, setAcademicYear] = useState('All');
  const [section, setSection] = useState('All');
  const [search, setSearch] = useState('');

  // Daily tab state
  const [date, setDate] = useState(getTodayISO());
  const [sheet, setSheet] = useState([]);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);

  // History tab state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [historyRecords, setHistoryRecords] = useState([]);
  const [historySummary, setHistorySummary] = useState({
    totalRecords: 0,
    presentCount: 0,
    absentCount: 0,
    percentage: 0,
  });
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Summary tab state
  const [summaryRows, setSummaryRows] = useState([]);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const loadDailySheet = useCallback(async () => {
    setLoadingSheet(true);
    try {
      const { data } = await api.get('/attendance/daily', {
        params: { date, department, academicYear, section, search: search.trim() },
      });
      setSheet(
        (data.sheet || []).map((row) => ({
          ...row,
          // Default unmarked rows to Present in UI only when user interacts or allow explicit toggle
          localStatus: row.status === 'Unmarked' ? 'Present' : row.status,
          wasMarked: row.status !== 'Unmarked',
          localRemarks: row.remarks || '',
        }))
      );
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load daily attendance sheet.'));
    } finally {
      setLoadingSheet(false);
    }
  }, [date, department, academicYear, section, search, toast]);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const { data } = await api.get('/attendance/history', {
        params: {
          startDate,
          endDate,
          status: statusFilter === 'All' ? '' : statusFilter,
          department,
          academicYear,
          section,
          search: search.trim(),
        },
      });
      setHistoryRecords(data.records || []);
      setHistorySummary(
        data.summary || { totalRecords: 0, presentCount: 0, absentCount: 0, percentage: 0 }
      );
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load attendance history.'));
    } finally {
      setLoadingHistory(false);
    }
  }, [startDate, endDate, statusFilter, department, academicYear, section, search, toast]);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const { data } = await api.get('/attendance/summary', {
        params: { startDate, endDate, department, academicYear, section, search: search.trim() },
      });
      setSummaryRows(data.summary || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load attendance summary.'));
    } finally {
      setLoadingSummary(false);
    }
  }, [startDate, endDate, department, academicYear, section, search, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'daily') loadDailySheet();
      if (activeTab === 'history') loadHistory();
      if (activeTab === 'summary') loadSummary();
    }, 180);
    return () => clearTimeout(timer);
  }, [activeTab, loadDailySheet, loadHistory, loadSummary]);

  const handleToggleStatus = (studentId, nextStatus) => {
    setSheet((prev) =>
      prev.map((row) =>
        row.student._id === studentId ? { ...row, localStatus: nextStatus } : row
      )
    );
  };

  const handleRemarkChange = (studentId, value) => {
    setSheet((prev) =>
      prev.map((row) =>
        row.student._id === studentId ? { ...row, localRemarks: value } : row
      )
    );
  };

  const handleMarkAll = (status) => {
    setSheet((prev) => prev.map((row) => ({ ...row, localStatus: status })));
  };

  const handleSaveDaily = async () => {
    if (!date) {
      toast.error('Please select a valid date.');
      return;
    }
    if (sheet.length === 0) {
      toast.error('No students match the current filter.');
      return;
    }

    setSavingSheet(true);
    try {
      const payload = {
        date,
        records: sheet.map((row) => ({
          studentId: row.student._id,
          status: row.localStatus,
          remarks: row.localRemarks,
        })),
      };
      const { data } = await api.post('/attendance/daily', payload);
      toast.success(data.message || 'Attendance saved successfully.');
      loadDailySheet();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save daily attendance.'));
    } finally {
      setSavingSheet(false);
    }
  };

  const presentInSheet = sheet.filter((r) => r.localStatus === 'Present').length;
  const absentInSheet = sheet.filter((r) => r.localStatus === 'Absent').length;

  const handleExportSummaryExcel = () => {
    if (summaryRows.length === 0) {
      toast.error('No attendance records available to export.');
      return;
    }
    exportToExcel(
      summaryRows.map((r) => ({
        'Student ID': r.student.studentId,
        'Roll Number': r.student.rollNumber,
        'Full Name': r.student.fullName,
        Department: r.student.department,
        Year: r.student.academicYear,
        Section: r.student.section,
        'Total Days': r.totalDays,
        'Present Days': r.presentDays,
        'Absent Days': r.absentDays,
        'Attendance %': `${r.percentage}%`,
      })),
      'Attendance Summary',
      `Attendance_Summary_${getTodayISO()}`
    );
    toast.success('Attendance summary exported to Excel.');
  };

  const handleExportSummaryPDF = () => {
    if (summaryRows.length === 0) {
      toast.error('No attendance records available to export.');
      return;
    }
    exportToPDF({
      title: 'Student Attendance Summary Report',
      subtitle: `Generated on ${new Date().toLocaleString()}${
        department !== 'All' ? ` · Department: ${department}` : ''
      }`,
      columns: ['Student ID', 'Roll No', 'Name', 'Department', 'Year/Sec', 'Total', 'Present', 'Absent', '%'],
      rows: summaryRows.map((r) => [
        r.student.studentId,
        r.student.rollNumber,
        r.student.fullName,
        r.student.department,
        `${r.student.academicYear} / ${r.student.section}`,
        r.totalDays,
        r.presentDays,
        r.absentDays,
        `${r.percentage}%`,
      ]),
      fileName: `Attendance_Summary_${getTodayISO()}`,
    });
    toast.success('Attendance summary exported to PDF.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Attendance Management</h2>
          <p className="text-sm text-slate-500">
            Record daily attendance, track percentages, and inspect historical logs.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {[
            { id: 'daily', label: 'Daily Sheet', icon: CalendarCheck },
            { id: 'history', label: 'History', icon: History },
            { id: 'summary', label: 'Percentages', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, roll no, or ID..."
              className="input-field pl-10"
            />
          </div>
          <div className="md:col-span-3">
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
          </div>
          <div className="md:col-span-2">
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="input-field"
            >
              <option value="All">All Years</option>
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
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
          </div>
        </div>
      </div>

      {/* DAILY SHEET TAB */}
      {activeTab === 'daily' && (
        <div className="space-y-4">
          <div className="card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="mr-2 text-xs font-semibold uppercase text-slate-500">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field inline-block w-auto py-2"
                />
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">
                  Present: {presentInSheet}
                </span>
                <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-700">
                  Absent: {absentInSheet}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkAll('Present')}
                className="btn-secondary py-2 text-xs"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Mark All Present</span>
              </button>
              <button
                type="button"
                onClick={() => handleMarkAll('Absent')}
                className="btn-secondary py-2 text-xs"
              >
                <XCircle className="h-4 w-4 text-rose-600" />
                <span>Mark All Absent</span>
              </button>
              <button
                type="button"
                onClick={handleSaveDaily}
                disabled={savingSheet || sheet.length === 0}
                className="btn-primary py-2 text-xs"
              >
                <Save className="h-4 w-4" />
                <span>{savingSheet ? 'Saving...' : 'Save Attendance'}</span>
              </button>
            </div>
          </div>

          <div className="card overflow-hidden">
            {loadingSheet ? (
              <div className="flex items-center justify-center p-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
              </div>
            ) : sheet.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Student</th>
                      <th className="px-5 py-3.5">Roll No. / ID</th>
                      <th className="px-5 py-3.5">Department &amp; Class</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Remarks (Optional)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {sheet.map((row) => (
                      <tr key={row.student._id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={row.student.profilePhoto}
                              name={row.student.fullName}
                              size="sm"
                            />
                            <div>
                              <p className="font-semibold text-slate-900">{row.student.fullName}</p>
                              {!row.wasMarked && (
                                <span className="text-[11px] font-medium text-amber-600">
                                  Not yet saved for {date}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3">
                          <p className="font-medium text-slate-800">{row.student.rollNumber}</p>
                          <p className="text-xs text-slate-500">{row.student.studentId}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-600">
                          <p className="font-medium text-slate-800">{row.student.department}</p>
                          <p>
                            {row.student.academicYear} · Sec {row.student.section}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3">
                          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(row.student._id, 'Present')}
                              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                                row.localStatus === 'Present'
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(row.student._id, 'Absent')}
                              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                                row.localStatus === 'Absent'
                                  ? 'bg-rose-600 text-white shadow-sm'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Absent
                            </button>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <input
                            type="text"
                            value={row.localRemarks}
                            onChange={(e) => handleRemarkChange(row.student._id, e.target.value)}
                            placeholder="Optional note..."
                            className="input-field py-1.5 text-xs"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                No students found matching the selected filters.
              </div>
            )}
          </div>
        </div>
      )}

      {/* HISTORY TAB */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="card flex flex-wrap items-end justify-between gap-4 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field py-2"
                >
                  <option value="All">All Statuses</option>
                  <option value="Present">Present Only</option>
                  <option value="Absent">Absent Only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-slate-700">
                Total: {historySummary.totalRecords}
              </span>
              <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-700">
                Present: {historySummary.presentCount}
              </span>
              <span className="rounded-lg bg-rose-50 px-3 py-1.5 text-rose-700">
                Absent: {historySummary.absentCount}
              </span>
              <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-blue-700">
                Rate: {historySummary.percentage}%
              </span>
            </div>
          </div>

          <div className="card overflow-hidden">
            {loadingHistory ? (
              <div className="flex items-center justify-center p-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
              </div>
            ) : historyRecords.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Roll No.</th>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {historyRecords.map((rec) => (
                      <tr key={rec._id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                          {rec.date}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              src={rec.student?.profilePhoto}
                              name={rec.student?.fullName}
                              size="sm"
                            />
                            <div>
                              <p className="font-semibold text-slate-900">{rec.student?.fullName}</p>
                              <p className="text-xs text-slate-500">{rec.student?.studentId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-slate-700">
                          {rec.student?.rollNumber}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-600">
                          {rec.student?.department} · {rec.student?.academicYear} (Sec{' '}
                          {rec.student?.section})
                        </td>
                        <td className="whitespace-nowrap px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              rec.status === 'Present'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">{rec.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                No attendance history records match your criteria.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUMMARY & PERCENTAGES TAB */}
      {activeTab === 'summary' && (
        <div className="space-y-4">
          <div className="card flex flex-wrap items-end justify-between gap-4 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field py-2"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportSummaryExcel}
                className="btn-secondary py-2 text-xs"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <span>Export Excel</span>
              </button>
              <button
                type="button"
                onClick={handleExportSummaryPDF}
                className="btn-primary py-2 text-xs"
              >
                <Download className="h-4 w-4" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>

          <div className="card overflow-hidden">
            {loadingSummary ? (
              <div className="flex items-center justify-center p-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
              </div>
            ) : summaryRows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Department / Class</th>
                      <th className="px-5 py-3 text-center">Total Classes</th>
                      <th className="px-5 py-3 text-center">Present</th>
                      <th className="px-5 py-3 text-center">Absent</th>
                      <th className="px-5 py-3">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {summaryRows.map((row) => {
                      const pctColor =
                        row.percentage >= 75
                          ? 'bg-emerald-600'
                          : row.percentage >= 60
                          ? 'bg-amber-500'
                          : 'bg-rose-600';
                      return (
                        <tr key={row.student._id} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={row.student.profilePhoto}
                                name={row.student.fullName}
                                size="sm"
                              />
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {row.student.fullName}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {row.student.studentId} · {row.student.rollNumber}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                            <p className="font-medium text-slate-800">{row.student.department}</p>
                            <p>
                              {row.student.academicYear} · Sec {row.student.section}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-slate-700">
                            {row.totalDays}
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-emerald-700">
                            {row.presentDays}
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-rose-700">
                            {row.absentDays}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className={`h-full rounded-full ${pctColor}`}
                                  style={{ width: `${Math.min(100, row.percentage)}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-slate-800">
                                {row.percentage}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                No attendance summary records available.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
