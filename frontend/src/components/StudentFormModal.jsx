import React, { useEffect, useState } from 'react';
import { X, Upload, Trash2 } from 'lucide-react';
import api, { extractErrorMessage, extractFieldErrors, getAssetUrl } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  ACADEMIC_YEARS,
  COURSES,
  DEPARTMENTS,
  GENDERS,
  SECTIONS,
  getTodayISO,
  toInputDate,
} from '../utils/constants';

const initialFormState = {
  studentId: '',
  fullName: '',
  rollNumber: '',
  dateOfBirth: '',
  gender: 'Male',
  email: '',
  mobileNumber: '',
  parentName: '',
  parentContact: '',
  address: '',
  department: DEPARTMENTS[0],
  course: COURSES[0],
  academicYear: ACADEMIC_YEARS[0],
  section: 'A',
  admissionDate: getTodayISO(),
};

export default function StudentFormModal({ open, student, onClose, onSaved }) {
  const [form, setForm] = useState(initialFormState);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const isEditing = Boolean(student?._id);

  useEffect(() => {
    if (!open) return;
    if (student) {
      setForm({
        studentId: student.studentId || '',
        fullName: student.fullName || '',
        rollNumber: student.rollNumber || '',
        dateOfBirth: toInputDate(student.dateOfBirth),
        gender: student.gender || 'Male',
        email: student.email || '',
        mobileNumber: student.mobileNumber || '',
        parentName: student.parentName || '',
        parentContact: student.parentContact || '',
        address: student.address || '',
        department: student.department || DEPARTMENTS[0],
        course: student.course || COURSES[0],
        academicYear: student.academicYear || ACADEMIC_YEARS[0],
        section: student.section || 'A',
        admissionDate: toInputDate(student.admissionDate) || getTodayISO(),
      });
      setPhotoPreview(student.profilePhoto ? getAssetUrl(student.profilePhoto) : '');
    } else {
      setForm({ ...initialFormState, admissionDate: getTodayISO() });
      setPhotoPreview('');
    }
    setPhotoFile(null);
    setRemovePhoto(false);
    setErrors({});
  }, [open, student]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrors((prev) => ({ ...prev, profilePhoto: 'Only JPG, PNG, or WEBP images are allowed.' }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, profilePhoto: 'Image must be 2 MB or smaller.' }));
      return;
    }
    setPhotoFile(file);
    setRemovePhoto(false);
    setPhotoPreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, profilePhoto: '' }));
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    setRemovePhoto(true);
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.studentId.trim()) nextErrors.studentId = 'Student ID is required.';
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!form.rollNumber.trim()) nextErrors.rollNumber = 'Roll number is required.';
    if (!form.dateOfBirth) nextErrors.dateOfBirth = 'Date of birth is required.';
    if (!form.gender) nextErrors.gender = 'Gender is required.';
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      nextErrors.email = 'Valid email address is required.';
    }
    if (!form.mobileNumber.trim() || !/^[0-9+\-\s()]{7,20}$/.test(form.mobileNumber.trim())) {
      nextErrors.mobileNumber = 'Enter a valid mobile number (7-20 digits).';
    }
    if (!form.parentName.trim()) nextErrors.parentName = 'Parent/Guardian name is required.';
    if (!form.parentContact.trim() || !/^[0-9+\-\s()]{7,20}$/.test(form.parentContact.trim())) {
      nextErrors.parentContact = 'Enter a valid parent contact number (7-20 digits).';
    }
    if (!form.address.trim()) nextErrors.address = 'Address is required.';
    if (!form.department.trim()) nextErrors.department = 'Department is required.';
    if (!form.course.trim()) nextErrors.course = 'Course is required.';
    if (!form.academicYear.trim()) nextErrors.academicYear = 'Academic year is required.';
    if (!form.section.trim()) nextErrors.section = 'Section is required.';
    if (!form.admissionDate) nextErrors.admissionDate = 'Admission date is required.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the highlighted validation errors.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        formData.append(key, String(value).trim());
      });
      if (photoFile) {
        formData.append('profilePhoto', photoFile);
      } else if (isEditing && removePhoto) {
        formData.append('removePhoto', 'true');
      }

      if (isEditing) {
        const { data } = await api.put(`/students/${student._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(data.message || 'Student updated successfully.');
        onSaved(data.student);
      } else {
        const { data } = await api.post('/students', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(data.message || 'Student added successfully.');
        onSaved(data.student);
      }
      onClose();
    } catch (err) {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
      }
      toast.error(extractErrorMessage(err, 'Failed to save student record.'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (label, name, type = 'text', placeholder = '', extraProps = {}) => (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
        {label} <span className="text-rose-500">*</span>
      </label>
      <input
        type={type}
        name={name}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        className={`input-field ${errors[name] ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
        {...extraProps}
      />
      {errors[name] && <p className="mt-1 text-xs font-medium text-rose-600">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEditing ? 'Edit Student Record' : 'Add New Student'}
            </h2>
            <p className="text-xs text-slate-500">
              Fill in all required academic, personal, and guardian details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Profile Photo Section */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-blue-200 bg-white flex items-center justify-center">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs font-semibold text-slate-400">No Photo</span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-semibold text-slate-800">Profile Photo</p>
              <p className="text-xs text-slate-500">
                Upload a student portrait (JPG, PNG, or WEBP, max 2 MB).
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="btn-secondary cursor-pointer py-1.5 px-3 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{photoPreview ? 'Change Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {photoPreview && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              {errors.profilePhoto && (
                <p className="text-xs font-medium text-rose-600">{errors.profilePhoto}</p>
              )}
            </div>
          </div>

          {/* Identity & Personal */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-blue-800">Identity & Personal Details</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {renderField('Student ID', 'studentId', 'text', 'e.g., STU-2026-001')}
              {renderField('Roll Number', 'rollNumber', 'text', 'e.g., CS26-101')}
              {renderField('Full Name', 'fullName', 'text', 'e.g., Aarav Sharma')}
              {renderField('Date of Birth', 'dateOfBirth', 'date')}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Gender <span className="text-rose-500">*</span>
                </label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="input-field"
                >
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                {errors.gender && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.gender}</p>
                )}
              </div>
              {renderField('Admission Date', 'admissionDate', 'date')}
            </div>
          </div>

          {/* Contact & Guardian */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-blue-800">Contact & Guardian Information</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {renderField('Email Address', 'email', 'email', 'student@college.edu')}
              {renderField('Mobile Number', 'mobileNumber', 'tel', '+1 555-012-3456')}
              {renderField('Parent / Guardian Name', 'parentName', 'text', 'Guardian full name')}
              {renderField('Parent Contact Number', 'parentContact', 'tel', '+1 555-019-9988')}
            </div>
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Residential Address <span className="text-rose-500">*</span>
              </label>
              <textarea
                name="address"
                rows={2}
                value={form.address}
                onChange={handleChange}
                placeholder="Street, City, State, Postal Code"
                className={`input-field ${errors.address ? 'border-rose-400' : ''}`}
              />
              {errors.address && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.address}</p>
              )}
            </div>
          </div>

          {/* Academic Placement */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-blue-800">Academic Placement</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Department <span className="text-rose-500">*</span>
                </label>
                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  className="input-field"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                {errors.department && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.department}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Course <span className="text-rose-500">*</span>
                </label>
                <select
                  name="course"
                  value={form.course}
                  onChange={handleChange}
                  className="input-field"
                >
                  {COURSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.course && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.course}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Academic Year <span className="text-rose-500">*</span>
                </label>
                <select
                  name="academicYear"
                  value={form.academicYear}
                  onChange={handleChange}
                  className="input-field"
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                {errors.academicYear && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.academicYear}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Section <span className="text-rose-500">*</span>
                </label>
                <select
                  name="section"
                  value={form.section}
                  onChange={handleChange}
                  className="input-field"
                >
                  {SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </select>
                {errors.section && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.section}</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? 'Saving...'
                : isEditing
                ? 'Update Student'
                : 'Register Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
