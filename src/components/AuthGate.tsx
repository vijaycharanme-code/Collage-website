import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import {
  ALLOWED_EMAIL_DOMAIN,
  IS_SUPABASE_MODE,
  signInAccount,
  signInWithDemoPreset,
  signUpAccount,
} from '../lib/campusStore';
import { DEMO_PROFILES } from '../lib/campusPresets';
import {
  DEPARTMENTS,
  type Department,
  type UserProfile,
  type UserRole,
} from '../types/campus';

interface AuthGateProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (profile: UserProfile) => void;
}

export function AuthGate({ isDark, onToggleTheme, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState<Department>('CSE / AI & ML');
  const [role, setRole] = useState<UserRole>('student');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const res = await signInAccount(email, password);
        if (res.error) {
          setError(res.error);
        } else if (res.profile) {
          onAuthenticated(res.profile);
        }
      } else {
        const res = await signUpAccount({
          email,
          password,
          fullName,
          department,
          requestedRole: role,
        });
        if (res.error) {
          setError(res.error);
        } else if (res.notice) {
          setNotice(res.notice);
          setMode('signin');
        } else if (res.profile) {
          onAuthenticated(res.profile);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(which: 'student' | 'staff') {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const profile = await signInWithDemoPreset(which);
      onAuthenticated(profile);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-[var(--ax-bg-body)] px-4 py-10 text-[var(--ax-text-primary)]">
      {/* Subtle Theme Switcher */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ax-border)] bg-[var(--ax-bg-surface)] text-[var(--ax-text-secondary)] transition-colors hover:border-[var(--ax-border-strong)] hover:text-[var(--ax-text-primary)]"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-[440px]">
        {/* Brand Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ax-accent)] text-[var(--ax-accent-fg)] shadow-sm">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[var(--ax-text-primary)]">
            HITS Campus Hub
          </h1>
          <p className="mt-1 text-sm text-[var(--ax-text-secondary)]">
            Hindustan Institute of Technology &amp; Science · Padur, Chennai
          </p>
        </div>

        {/* Main Auth Card */}
        <div className="ax-card-static rounded-3xl p-6 shadow-[0_8px_28px_rgba(17,18,20,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.35)] sm:p-7">
          {/* Segmented Tabs */}
          <div
            className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-[var(--ax-bg-subtle)] p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
                setNotice(null);
              }}
              className={`min-h-[40px] rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                mode === 'signin'
                  ? 'bg-[var(--ax-bg-surface)] text-[var(--ax-text-primary)] shadow-xs'
                  : 'text-[var(--ax-text-secondary)] hover:text-[var(--ax-text-primary)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
                setNotice(null);
              }}
              className={`min-h-[40px] rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-[var(--ax-bg-surface)] text-[var(--ax-text-primary)] shadow-xs'
                  : 'text-[var(--ax-text-secondary)] hover:text-[var(--ax-text-primary)]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-2xl bg-red-500/10 px-3.5 py-3 text-sm text-red-600 dark:text-red-400"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-2xl bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                >
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Max or Dr. Kavitha R."
                  className="ax-input h-11 w-full rounded-2xl px-3.5 text-sm"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
              >
                College Email (@{ALLOWED_EMAIL_DOMAIN})
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`name@${ALLOWED_EMAIL_DOMAIN}`}
                className="ax-input h-11 w-full rounded-2xl px-3.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="ax-input h-11 w-full rounded-2xl px-3.5 text-sm"
              />
            </div>

            {mode === 'signup' && (
              <>
                <div>
                  <label
                    htmlFor="auth-department"
                    className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]"
                  >
                    Department
                  </label>
                  <select
                    id="auth-department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as Department)}
                    className="ax-input h-11 w-full rounded-2xl px-3.5 text-sm"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--ax-text-secondary)]">
                    Campus Role
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('student')}
                      className={`flex min-h-[44px] items-center justify-center rounded-2xl border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                        role === 'student'
                          ? 'border-[var(--ax-accent)] bg-[var(--ax-accent)] text-[var(--ax-accent-fg)]'
                          : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                      }`}
                    >
                      Student
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('staff')}
                      className={`flex min-h-[44px] items-center justify-center rounded-2xl border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                        role === 'staff'
                          ? 'border-[var(--ax-accent)] bg-[var(--ax-accent)] text-[var(--ax-accent-fg)]'
                          : 'border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] text-[var(--ax-text-primary)] hover:border-[var(--ax-border-strong)]'
                      }`}
                    >
                      Faculty / Staff
                    </button>
                  </div>
                  {role === 'staff' && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--ax-text-secondary)]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                      Faculty publishing access is verified against the HITS faculty whitelist.
                    </p>
                  )}
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="ax-accent-btn mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-medium disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Please wait…'
                  : mode === 'signin'
                    ? 'Sign in to Campus Hub'
                    : 'Create Campus Account'}
              </span>
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {/* 1-Click Demo Login Cards (only shown in local demo mode) */}
          {!IS_SUPABASE_MODE && (
            <div className="mt-6 border-t border-[var(--ax-border)] pt-5">
              <p className="mb-3 text-center text-xs font-medium text-[var(--ax-text-secondary)]">
                Quick Demo Access — Explore Campus Hub Instantly
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin('student')}
                  className="group flex min-h-[60px] items-center gap-3 rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] p-3 text-left transition-all hover:border-[var(--ax-border-strong)] hover:bg-[var(--ax-bg-surface)]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ax-accent)] text-xs font-semibold text-[var(--ax-accent-fg)]">
                    {DEMO_PROFILES.student.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[var(--ax-text-primary)]">
                        {DEMO_PROFILES.student.full_name}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--ax-text-secondary)]">
                      Student · {DEMO_PROFILES.student.department}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin('staff')}
                  className="group flex min-h-[60px] items-center gap-3 rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-bg-subtle)] p-3 text-left transition-all hover:border-[var(--ax-border-strong)] hover:bg-[var(--ax-bg-surface)]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                    {DEMO_PROFILES.staff.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[var(--ax-text-primary)]">
                        {DEMO_PROFILES.staff.full_name}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--ax-text-secondary)]">
                      Faculty / Staff · Publisher
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-[var(--ax-text-secondary)]">
          Verified opportunities exclusively for @{ALLOWED_EMAIL_DOMAIN} members
        </p>
      </div>
    </div>
  );
}
