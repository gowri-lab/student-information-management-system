import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  UserCheck,
  UserX,
  ArrowRight,
  RefreshCw,
  CalendarDays,
  TrendingUp,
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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import { formatDate, getTodayISO } from '../utils/constants';

const DEPT_COLORS = ['#2563eb', '#0284c7', '#4f46e5', '#0d9488', '#3b82f6', '#6366f1', '#1d4ed8'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const fetchDashboard = async (dateValue = selectedDate) => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard', { params: { date: dateValue } });
      setData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(selectedDate);
  }, [selectedDate]);

  const stats = data?.stats || {
    totalStudents: 0,
    totalDepartments: 0,
    presentToday: 0,
    absentToday: 0,
    unmarkedToday: 0,
    attendanceRateToday: 0,
    avgAcademicPercentage: 0,
  };

  const kpiCards = [
    {
      label: 'Total Students',
      value: stats.totalStudents,
      sub: 'Enrolled across all courses',
      icon: Users,
      iconBg: 'bg-blue-100 text-blue-700',
      border: 'border-l-4 border-l-blue-600',
    },
    {
      label: 'Total Departments',
      value: stats.totalDepartments,
      sub: 'Active academic departments',
      icon: Building2,
      iconBg: 'bg-indigo-100 text-indigo-700',
      border: 'border-l-4 border-l-indigo-600',
    },
    {
      label: 'Present Students',
      value: stats.presentToday,
      sub: `${stats.attendanceRateToday}% rate on ${selectedDate}`,
      icon: UserCheck,
      iconBg: 'bg-emerald-100 text-emerald-700',
      border: 'border-l-4 border-l-emerald-600',
    },
    {
      label: 'Absent Students',
      value: stats.absentToday,
      sub: `${stats.unmarkedToday} unmarked on ${selectedDate}`,
      icon: UserX,
      iconBg: 'bg-rose-100 text-rose-700',
      border: 'border-l-4 border-l-rose-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Institutional Overview</h2>
          <p className="text-sm text-slate-500">
            Live metrics from student records, attendance logs, and academic evaluations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 shadow-sm">
            <CalendarDays className="h-4 w-4 text-blue-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm font-medium text-slate-700 focus:outline-none"
              aria-label="Attendance summary date"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchDashboard(selectedDate)}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`card p-5 ${card.border}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {loading ? '—' : card.value}
                  </p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Attendance Trend */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Attendance Statistics</h3>
              <p className="text-xs text-slate-500">
                Daily present vs. absent student counts across recent recorded dates
              </p>
            </div>
            <Link
              to="/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <span>Mark Attendance</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data?.attendanceTrend?.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.attendanceTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '0.75rem',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="present" name="Present" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="absent" name="Absent" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
              <TrendingUp className="h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-700">No attendance history yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Record daily attendance to view attendance trends here.
              </p>
              <Link to="/attendance" className="btn-primary mt-4 py-2 text-xs">
                Record Today&apos;s Attendance
              </Link>
            </div>
          )}
        </div>

        {/* Department Distribution */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Students by Department</h3>
              <p className="text-xs text-slate-500">Current enrollment split</p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
              {stats.totalDepartments} Depts
            </span>
          </div>

          {data?.departmentDistribution?.length > 0 ? (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.departmentDistribution}
                      dataKey="count"
                      nameKey="department"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {data.departmentDistribution.map((entry, idx) => (
                        <Cell key={entry.department} fill={DEPT_COLORS[idx % DEPT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-2 max-h-28 overflow-y-auto pr-1">
                {data.departmentDistribution.map((item, idx) => (
                  <div key={item.department} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: DEPT_COLORS[idx % DEPT_COLORS.length] }}
                      />
                      <span className="truncate font-medium text-slate-700">{item.department}</span>
                    </div>
                    <span className="font-semibold text-slate-900">{item.count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
              <Building2 className="h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-700">No departments yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Add students to populate department statistics.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Registrations */}
      <div className="card overflow-hidden">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Student Registrations</h3>
            <p className="text-xs text-slate-500">Most recently added student records</p>
          </div>
          <Link
            to="/students"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            <span>View All Students</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {data?.recentStudents?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Student ID</th>
                  <th className="px-6 py-3">Roll No.</th>
                  <th className="px-6 py-3">Department &amp; Course</th>
                  <th className="px-6 py-3">Year / Sec</th>
                  <th className="px-6 py-3">Admission Date</th>
                  <th className="px-6 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {data.recentStudents.map((student) => (
                  <tr key={student._id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar src={student.profilePhoto} name={student.fullName} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900">{student.fullName}</p>
                          <p className="text-xs text-slate-500">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-medium text-blue-700">
                      {student.studentId}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-700">
                      {student.rollNumber}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <p className="font-medium text-slate-800">{student.department}</p>
                      <p className="text-xs text-slate-500">{student.course}</p>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">
                      {student.academicYear} · Sec {student.section}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">
                      {formatDate(student.admissionDate)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-right">
                      <Link
                        to={`/students/${student._id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center">
            <Users className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No students registered yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Start by adding your first student in the Student Management section.
            </p>
            <Link to="/students" className="btn-primary mt-4 py-2 text-xs">
              Go to Student Management
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
