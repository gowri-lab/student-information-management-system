import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Calendar,
  User,
  Users,
  BookOpen,
  CalendarCheck,
  GraduationCap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import StudentFormModal from '../components/StudentFormModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate } from '../utils/constants';

export default function StudentProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/students/${id}`);
      setProfile(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load student profile.'));
      navigate('/students');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { data } = await api.delete(`/students/${id}`);
      toast.success(data.message || 'Student deleted.');
      navigate('/students');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete student.'));
      setDeleting(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
      </div>
    );
  }

  const { student, attendanceSummary, academicRecords } = profile;

  const detailItems = [
    { label: 'Student ID', value: student.studentId, icon: User },
    { label: 'Roll Number', value: student.rollNumber, icon: BookOpen },
    { label: 'Date of Birth', value: formatDate(student.dateOfBirth), icon: Calendar },
    { label: 'Gender', value: student.gender, icon: User },
    { label: 'Email Address', value: student.email, icon: Mail },
    { label: 'Mobile Number', value: student.mobileNumber, icon: Phone },
    { label: 'Parent / Guardian', value: student.parentName, icon: Users },
    { label: 'Parent Contact', value: student.parentContact, icon: Phone },
    { label: 'Department', value: student.department, icon: BookOpen },
    { label: 'Course', value: student.course, icon: GraduationCap },
    { label: 'Academic Year', value: student.academicYear, icon: Calendar },
    { label: 'Section', value: `Section ${student.section}`, icon: Users },
    { label: 'Admission Date', value: formatDate(student.admissionDate), icon: Calendar },
    { label: 'Residential Address', value: student.address, icon: MapPin },
  ];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/students" className="btn-secondary py-2 text-xs">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Students</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary py-2 text-xs">
            <Pencil className="h-4 w-4" />
            <span>Edit Profile</span>
          </button>
          <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger py-2 text-xs">
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Hero Profile Banner */}
      <div className="card overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <Avatar
                src={student.profilePhoto}
                name={student.fullName}
                size="xl"
                className="ring-4 ring-white shadow-md"
              />
              <div className="pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold text-slate-900">{student.fullName}</h2>
                  <span className="rounded-full bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700 border border-blue-200">
                    {student.studentId}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {student.course} · {student.department} · {student.academicYear} (Section{' '}
                  {student.section})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
                <p className="text-[11px] font-semibold uppercase text-slate-500">Attendance</p>
                <p className="text-lg font-bold text-blue-700">{attendanceSummary.percentage}%</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
                <p className="text-[11px] font-semibold uppercase text-slate-500">Semesters</p>
                <p className="text-lg font-bold text-slate-900">{academicRecords.length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Complete Information Grid */}
      <div className="card p-6">
        <h3 className="mb-4 text-base font-bold text-slate-900">Complete Student Information</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {detailItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 ${
                  item.label === 'Residential Address' ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <Icon className="h-3.5 w-3.5 text-blue-600" />
                  <span>{item.label}</span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-slate-900 break-words">{item.value}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Attendance & Academic Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Attendance Summary */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Attendance Summary</h3>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
              {attendanceSummary.percentage}% Overall
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Total Days</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{attendanceSummary.totalDays}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200">
              <p className="text-xs text-emerald-700">Present</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">
                {attendanceSummary.presentDays}
              </p>
            </div>
            <div className="rounded-xl bg-rose-50 p-3 border border-rose-200">
              <p className="text-xs text-rose-700">Absent</p>
              <p className="mt-1 text-xl font-bold text-rose-700">
                {attendanceSummary.absentDays}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Recent Attendance History
            </h4>
            {attendanceSummary.recentRecords.length > 0 ? (
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                {attendanceSummary.recentRecords.map((rec) => (
                  <div
                    key={rec._id}
                    className="flex items-center justify-between px-4 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800">{rec.date}</p>
                      {rec.remarks && <p className="text-xs text-slate-500">{rec.remarks}</p>}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        rec.status === 'Present'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                No attendance records recorded for this student yet.
              </p>
            )}
          </div>
        </div>

        {/* Semester Performance Chart */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Academic Trend</h3>
            </div>
            <Link
              to="/academics"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage Marks
            </Link>
          </div>

          {academicRecords.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={academicRecords} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="semester" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="percentage" name="Percentage (%)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center p-6">
              <div>
                <p className="text-sm font-semibold text-slate-700">No semester results yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Add subject-wise marks from the Academics section.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Semester-Wise Detailed Results */}
      {academicRecords.length > 0 && (
        <div className="card p-6 space-y-5">
          <h3 className="text-base font-bold text-slate-900">Semester-Wise Academic Results</h3>
          <div className="space-y-5">
            {academicRecords.map((record) => (
              <div key={record._id} className="overflow-hidden rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-4 py-3 border-b border-slate-200">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {record.semester}
                      {record.academicTerm ? ` (${record.academicTerm})` : ''}
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200 text-slate-700">
                      Total: {record.totalMarks} / {record.totalMaxMarks}
                    </span>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 border border-blue-200 text-blue-700">
                      {record.percentage}% (Grade {record.grade})
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-1 ${
                        record.resultStatus === 'Pass'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {record.resultStatus}
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-white text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 text-left">Code</th>
                        <th className="px-4 py-2.5 text-left">Subject</th>
                        <th className="px-4 py-2.5 text-right">Marks Obtained</th>
                        <th className="px-4 py-2.5 text-right">Max Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {record.subjects.map((sub, idx) => (
                        <tr key={`${record._id}-${idx}`}>
                          <td className="px-4 py-2 font-mono text-xs text-slate-500">
                            {sub.subjectCode || '—'}
                          </td>
                          <td className="px-4 py-2 font-medium text-slate-800">{sub.subjectName}</td>
                          <td className="px-4 py-2 text-right font-semibold text-slate-900">
                            {sub.marksObtained}
                          </td>
                          <td className="px-4 py-2 text-right text-slate-500">{sub.maxMarks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <StudentFormModal
        open={editOpen}
        student={student}
        onClose={() => setEditOpen(false)}
        onSaved={() => fetchProfile()}
      />

      <ConfirmModal
        open={deleteOpen}
        title="Delete Student Profile"
        message={`Permanently delete ${student.fullName} (${student.studentId}) and all associated attendance and academic records?`}
        confirmText="Delete Student"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
