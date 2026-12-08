import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  FilterX,
  Users,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import StudentFormModal from '../components/StudentFormModal';
import ConfirmModal from '../components/ConfirmModal';
import { ACADEMIC_YEARS, DEPARTMENTS, SECTIONS, formatDate } from '../utils/constants';

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filterOptions, setFilterOptions] = useState({
    departments: DEPARTMENTS,
    academicYears: ACADEMIC_YEARS,
    sections: SECTIONS,
  });

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [academicYear, setAcademicYear] = useState('All');
  const [section, setSection] = useState('All');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/students', {
        params: {
          search: search.trim(),
          department,
          academicYear,
          section,
          page,
          limit: 20,
        },
      });
      setStudents(data.students || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });

      const mergedDepts = Array.from(
        new Set([...DEPARTMENTS, ...(data.filterOptions?.departments || [])])
      ).sort();
      const mergedYears = Array.from(
        new Set([...ACADEMIC_YEARS, ...(data.filterOptions?.academicYears || [])])
      ).sort();
      const mergedSections = Array.from(
        new Set([...SECTIONS, ...(data.filterOptions?.sections || [])])
      ).sort();

      setFilterOptions({
        departments: mergedDepts,
        academicYears: mergedYears,
        sections: mergedSections,
      });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to fetch student records.'));
    } finally {
      setLoading(false);
    }
  }, [search, department, academicYear, section, page, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const handleClearFilters = () => {
    setSearch('');
    setDepartment('All');
    setAcademicYear('All');
    setSection('All');
    setPage(1);
  };

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/students/${deleteTarget._id}`);
      toast.success(data.message || 'Student deleted successfully.');
      setDeleteTarget(null);
      fetchStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete student.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Add Action */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Student Directory</h2>
          <p className="text-sm text-slate-500">
            Search, filter, register, update, and inspect complete student profiles ({pagination.total} total).
          </p>
        </div>
        <button type="button" onClick={handleOpenAdd} className="btn-primary">
          <Plus className="h-4 w-4" />
          <span>Add New Student</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by full name, roll number, or student ID..."
              className="input-field pl-10"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by department"
            >
              <option value="All">All Departments</option>
              {filterOptions.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={academicYear}
              onChange={(e) => {
                setAcademicYear(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by academic year"
            >
              <option value="All">All Years</option>
              {filterOptions.academicYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 md:col-span-2">
            <select
              value={section}
              onChange={(e) => {
                setSection(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by section"
            >
              <option value="All">All Sec</option>
              {filterOptions.sections.map((sec) => (
                <option key={sec} value={sec}>
                  Sec {sec}
                </option>
              ))}
            </select>

            {(search || department !== 'All' || academicYear !== 'All' || section !== 'All') && (
              <button
                type="button"
                onClick={handleClearFilters}
                title="Clear filters"
                className="btn-secondary px-3"
              >
                <FilterX className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          </div>
        ) : students.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Student ID / Roll No.</th>
                    <th className="px-5 py-3.5">Department &amp; Course</th>
                    <th className="px-5 py-3.5">Year / Section</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Admission</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {students.map((student) => (
                    <tr key={student._id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar src={student.profilePhoto} name={student.fullName} size="md" />
                          <div>
                            <Link
                              to={`/students/${student._id}`}
                              className="font-semibold text-slate-900 hover:text-blue-600"
                            >
                              {student.fullName}
                            </Link>
                            <p className="text-xs text-slate-500">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="font-semibold text-blue-700">{student.studentId}</p>
                        <p className="text-xs text-slate-500">Roll: {student.rollNumber}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="font-medium text-slate-800">{student.department}</p>
                        <p className="text-xs text-slate-500">{student.course}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {student.academicYear} · Sec {student.section}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                        <p>{student.mobileNumber}</p>
                        <p className="text-slate-400">Parent: {student.parentContact}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                        {formatDate(student.admissionDate)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/students/${student._id}`}
                            title="View Full Profile"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(student)}
                            title="Edit Student"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(student)}
                            title="Delete Student"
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

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-sm">
                <p className="text-slate-600">
                  Page <span className="font-semibold">{pagination.page}</span> of{' '}
                  <span className="font-semibold">{pagination.totalPages}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="p-12 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No student records found</h3>
            <p className="mt-1 text-sm text-slate-500">
              {search || department !== 'All' || academicYear !== 'All' || section !== 'All'
                ? 'Try adjusting your search query or clearing filters.'
                : 'Add your first student to start building the institutional directory.'}
            </p>
            <button type="button" onClick={handleOpenAdd} className="btn-primary mt-5">
              <Plus className="h-4 w-4" />
              <span>Add New Student</span>
            </button>
          </div>
        )}
      </div>

      <StudentFormModal
        open={formOpen}
        student={editingStudent}
        onClose={() => setFormOpen(false)}
        onSaved={() => fetchStudents()}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Student Record"
        message={`Are you sure you want to delete ${deleteTarget?.fullName} (${deleteTarget?.studentId})? This will permanently remove their profile, attendance history, and academic records.`}
        confirmText="Delete Student"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
