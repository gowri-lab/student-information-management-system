import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { School, Lock, Mail, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const validate = () => {
    const next = {};
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back! Signed in successfully.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/70 to-slate-100 p-4">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:grid-cols-5">
        {/* Brand Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-blue-700 to-blue-900 p-8 text-white md:col-span-2">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                <School className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">EduCore SIMS</h1>
                <p className="text-xs text-blue-200">Administration Portal</p>
              </div>
            </div>
            <h2 className="mt-8 text-2xl font-bold leading-snug">
              Unified Student Information Management
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-blue-100">
              Securely manage student records, daily attendance, semester academic performance, and institutional reports in one place.
            </p>
          </div>
          <div className="mt-8 rounded-xl bg-white/10 p-4 text-xs text-blue-100">
            <p className="font-semibold text-white">Authorized Access Only</p>
            <p className="mt-1">
              Sign in with your administrator credentials or register using an institutional authorization code.
            </p>
          </div>
        </div>

        {/* Form Panel */}
        <div className="p-8 md:col-span-3 sm:p-10">
          <h2 className="text-2xl font-bold text-slate-900">Administrator Sign In</h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter your credentials to access the management dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, email: e.target.value }));
                    setErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="admin@institution.edu"
                  className={`input-field pl-10 ${errors.email ? 'border-rose-400' : ''}`}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, password: e.target.value }));
                    setErrors((p) => ({ ...p, password: '' }));
                  }}
                  placeholder="Enter your password"
                  className={`input-field pl-10 pr-10 ${errors.password ? 'border-rose-400' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
              )}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <span>{submitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
            Authorized new administrator?{' '}
            <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700">
              Register Admin Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
