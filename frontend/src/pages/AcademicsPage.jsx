import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  GraduationCap,
  X,
  PlusCircle,
  MinusCircle,
  Eye,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import ConfirmModal from '../components/ConfirmModal';
import { DEPARTMENTS, SEMESTERS } from '../utils/constants';

const emptySubject = () => ({
  subjectCode: '',
  subjectName: '',
  marksObtained: '',
  maxMarks: '100',
});

export default function AcademicsPage() {
  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');

  // Form Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [studentId, setStudentId] = useState('');
  const [semester, setSemester] = useState(SEMESTERS[0]);
  const [academicTerm, setAcademicTerm] = useState('');
  const [remarks, setRemarks] = useState('');
  const [subjects, setSubjects] = useState([emptySubject()]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // View Marks Detail Modal
  const [viewingRecord, setViewingRecord] = useState(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/academics', {
        params: {
          search: search.trim(),
          semester: semesterFilter,
          department: departmentFilter,
        },
      });
      setRecords(data.records || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load academic records.'));
    } finally {
      setLoading(false);
    }
  }, [search, semesterFilter, departmentFilter, toast]);

  const fetchStudents = useCallback(async () => {
    try {
      const { data } = await api.get('/students', { params: { limit: 200 } });
      setStudents(data.students || []);
    } catch {
      // Handled silently if list fails
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecords();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const livePreview = useMemo(() => {
    const totalMarks = subjects.reduce((sum, s) => sum + (Number(s.marksObtained) || 0), 0);
    const totalMax = subjects.reduce((sum, s) => sum + (Number(s.maxMarks) || 0), 0);
    const percentage = totalMax > 0 ? Number(((totalMarks / totalMax) * 100).toFixed(2)) : 0;
    return { totalMarks, totalMax, percentage };
  }, [subjects]);

  const openCreateModal = () => {
    setEditingRecord(null);
    setStudentId(students[0]?._id || '');
    setSemester(SEMESTERS[0]);
    setAcademicTerm('');
    setRemarks('');
    setSubjects([emptySubject()]);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (rec) => {
    setEditingRecord(rec);
    setStudentId(rec.student?._id || '');
    setSemester(rec.semester);
    setAcademicTerm(rec.academicTerm || '');
    setRemarks(rec.remarks || '');
    setSubjects(
      rec.subjects.map((s) => ({
        subjectCode: s.subjectCode || '',
        subjectName: s.subjectName,
        marksObtained: String(s.marksObtained),
        maxMarks: String(s.maxMarks),
      }))
    );
    setFormError('');
    setModalOpen(true);
  };

  const handleSubjectChange = (index, field, value) => {
    setSubjects((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
    setFormError('');
  };

  const addSubjectRow = () => {
    setSubjects((prev) => [...prev, emptySubject()]);
  };

  const removeSubjectRow = (index) => {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editingRecord && !studentId) {
      setFormError('Please select a student.');
      return;
    }
    if (!semester.trim()) {
      setFormError('Please select a semester.');
      return;
    }

    for (let i = 0; i < subjects.length; i += 1) {
      const s = subjects[i];
      if (!s.subjectName.trim()) {
        setFormError(`Subject #${i + 1}: Subject name is required.`);
        return;
      }
      const obtained = Number(s.marksObtained);
      const max = Number(s.maxMarks);
      if (Number.isNaN(obtained) || obtained < 0) {
        setFormError(`Subject #${i + 1}: Marks obtained must be 0 or greater.`);
        return;
      }
      if (Number.isNaN(max) || max < 1) {
        setFormError(`Subject #${i + 1}: Maximum marks must be at least 1.`);
        return;
      }
      if (obtained > max) {
        setFormError(`Subject #${i + 1}: Marks obtained (${obtained}) cannot exceed max marks (${max}).`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        studentId,
        semester,
        academicTerm,
        remarks,
        subjects: subjects.map((s) => ({
          subjectCode: s.subjectCode.trim().toUpperCase(),
          subjectName: s.subjectName.trim(),
          marksObtained: Number(s.marksObtained),
          maxMarks: Number(s.maxMarks),
        })),
      };

      if (editingRecord) {
        const { data } = await api.put(`/academics/${editingRecord._id}`, payload);
        toast.success(data.message || 'Academic record updated.');
      } else {
        const { data } = await api.post('/academics', payload);
        toast.success(data.message || 'Academic record saved.');
      }
      setModalOpen(false);
      fetchRecords();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save academic marks.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/academics/${deleteTarget._id}`);
      toast.success(data.message || 'Academic record deleted.');
      setDeleteTarget(null);
      fetchRecords();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete academic record.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Academic Performance &amp; Marks</h2>
          <p className="text-sm text-slate-500">
            Record subject-wise marks, calculate semester percentages, and manage student results.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={students.length === 0}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          <span>Add Semester Marks</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, roll number, or ID..."
              className="input-field pl-10"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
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
          <div className="md:col-span-3">
            <select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="input-field"
            >
              <option value="All">All Semesters</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          </div>
        ) : records.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Semester</th>
                  <th className="px-5 py-3.5 text-center">Subjects</th>
                  <th className="px-5 py-3.5 text-center">Total Marks</th>
                  <th className="px-5 py-3.5 text-center">Percentage</th>
                  <th className="px-5 py-3.5 text-center">Grade &amp; Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={rec.student?.profilePhoto}
                          name={rec.student?.fullName}
                          size="sm"
                        />
                        <div>
                          <Link
                            to={`/students/${rec.student?._id}`}
                            className="font-semibold text-slate-900 hover:text-blue-600"
                          >
                            {rec.student?.fullName}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {rec.student?.rollNumber} · {rec.student?.department}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <p className="font-semibold text-slate-800">{rec.semester}</p>
                      {rec.academicTerm && (
                        <p className="text-xs text-slate-500">{rec.academicTerm}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center font-medium text-slate-700">
                      {rec.subjects.length}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center font-semibold text-slate-900">
                      {rec.totalMarks} / {rec.totalMaxMarks}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center font-bold text-blue-700">
                      {rec.percentage}%
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          rec.resultStatus === 'Pass'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        Grade {rec.grade} · {rec.resultStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingRecord(rec)}
                          title="View Subject Marks"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(rec)}
                          title="Edit Marks"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rec)}
                          title="Delete Record"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <GraduationCap className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No academic records found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {students.length === 0
                ? 'Register students first before entering semester marks.'
                : 'Add semester-wise subject marks to track academic performance.'}
            </p>
            {students.length > 0 && (
              <button type="button" onClick={openCreateModal} className="btn-primary mt-5">
                <Plus className="h-4 w-4" />
                <span>Add Semester Marks</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create / Edit Semester Marks Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingRecord ? 'Edit Semester Marks' : 'Record Semester Marks'}
                </h3>
                <p className="text-xs text-slate-500">
                  Enter subject-wise marks; totals, grade, and percentage calculate automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                    Student *
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    disabled={Boolean(editingRecord)}
                    className="input-field"
                  >
                    <option value="">Select student...</option>
                    {students.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.fullName} ({s.rollNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                    Semester *
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="input-field"
                  >
                    {SEMESTERS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                    Academic Term
                  </label>
                  <input
                    type="text"
                    value={academicTerm}
                    onChange={(e) => setAcademicTerm(e.target.value)}
                    placeholder="e.g., Fall 2026"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">Subject-Wise Marks</h4>
                  <button
                    type="button"
                    onClick={addSubjectRow}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Add Subject</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {subjects.map((subj, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          value={subj.subjectCode}
                          onChange={(e) => handleSubjectChange(idx, 'subjectCode', e.target.value)}
                          placeholder="Code"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={subj.subjectName}
                          onChange={(e) => handleSubjectChange(idx, 'subjectName', e.target.value)}
                          placeholder="Subject Name *"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={subj.marksObtained}
                          onChange={(e) => handleSubjectChange(idx, 'marksObtained', e.target.value)}
                          placeholder="Marks *"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="number"
                          min="1"
                          value={subj.maxMarks}
                          onChange={(e) => handleSubjectChange(idx, 'maxMarks', e.target.value)}
                          placeholder="Max *"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <div className="flex justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() => removeSubjectRow(idx)}
                          disabled={subjects.length <= 1}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                          title="Remove subject"
                        >
                          <MinusCircle className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                <span className="text-xs font-semibold uppercase text-blue-800">
                  Live Calculation Preview
                </span>
                <div className="flex items-center gap-4 text-sm font-bold text-blue-900">
                  <span>
                    Total: {livePreview.totalMarks} / {livePreview.totalMax}
                  </span>
                  <span>Percentage: {livePreview.percentage}%</span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional faculty comment"
                  className="input-field"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingRecord ? 'Update Results' : 'Save Results'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Subject Breakdown Modal */}
      {viewingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {viewingRecord.student?.fullName} — {viewingRecord.semester}
                </h3>
                <p className="text-xs text-slate-500">
                  {viewingRecord.student?.rollNumber} · {viewingRecord.student?.department}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                  <p className="text-xs text-slate-500">Total Score</p>
                  <p className="text-lg font-bold text-slate-900">
                    {viewingRecord.totalMarks} / {viewingRecord.totalMaxMarks}
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 border border-blue-200">
                  <p className="text-xs text-blue-700">Percentage</p>
                  <p className="text-lg font-bold text-blue-700">{viewingRecord.percentage}%</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200">
                  <p className="text-xs text-emerald-700">Grade / Status</p>
                  <p className="text-lg font-bold text-emerald-700">
                    {viewingRecord.grade} ({viewingRecord.resultStatus})
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Code</th>
                      <th className="px-4 py-2.5 text-left">Subject</th>
                      <th className="px-4 py-2.5 text-right">Marks</th>
                      <th className="px-4 py-2.5 text-right">Max</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewingRecord.subjects.map((s, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2 font-mono text-xs text-slate-500">
                          {s.subjectCode || '—'}
                        </td>
                        <td className="px-4 py-2 font-medium text-slate-800">{s.subjectName}</td>
                        <td className="px-4 py-2 text-right font-semibold">{s.marksObtained}</td>
                        <td className="px-4 py-2 text-right text-slate-500">{s.maxMarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Academic Record"
        message={`Delete ${deleteTarget?.semester} marks for ${deleteTarget?.student?.fullName}?`}
        confirmText="Delete Record"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
