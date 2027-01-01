'use client';
// RESPONSIBILITY: Step B of Library Creation Wizard; captures Main Admin account (email-only login, auto-derived backend username, fixed Active status).
// FLOW: SuperadminLibrariesCreateAccountModal -> SuperadminLibrariesCreateStepAdmin -> onChange(LibraryMainAdminAccount)
import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail, Phone, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react';
import type { LibraryMainAdminAccount } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface StepAdminProps {
  data: LibraryMainAdminAccount;
  onChange: (updated: LibraryMainAdminAccount) => void;
  defaultEmail?: string;
  defaultOwner?: string;
}

const INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';

export default function SuperadminLibrariesCreateStepAdmin({
  data,
  onChange,
  defaultEmail,
  defaultOwner,
}: StepAdminProps) {
  const [showPassword, setShowPassword] = useState(false);

  const handleGenerateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const buf = new Uint32Array(8);
    globalThis.crypto.getRandomValues(buf);
    const randomPart = Array.from(buf, (n) => chars.charAt(n % chars.length)).join('');
    onChange({ ...data, tempPassword: `Lib@${randomPart}` });
    setShowPassword(true);
  };

  const handleAutoFillFromOwner = () => {
    onChange({
      ...data,
      adminName: data.adminName.trim() || defaultOwner?.trim() || '',
      adminEmail: data.adminEmail.trim() || defaultEmail?.trim() || '',
    });
  };

  const emailInvalid = Boolean(data.adminEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.adminEmail.trim()));
  const passwordTooShort = Boolean(data.tempPassword && data.tempPassword.trim().length > 0 && data.tempPassword.trim().length < 12);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <UserCheck size={18} strokeWidth={2} className="text-purple-text" />
          <h3 className="text-sm font-bold text-text-primary">Section B: Main Admin Account Creation</h3>
        </div>
        {(defaultOwner || defaultEmail) && (
          <button
            type="button"
            onClick={handleAutoFillFromOwner}
            className="text-xs font-bold text-purple-text hover:underline flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 size={18} strokeWidth={2} className="text-success-text" />
            <span>Copy From Owner Details</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="create-admin-name" className={LABEL_CLS}>
            Admin Full Name <span className="text-danger-text">*</span>
          </label>
          <input
            id="create-admin-name"
            data-testid="superadmin_libraries_overview-create-admin-name-input"
            maxLength={120}
            type="text"
            required
            placeholder="e.g. Rajesh Sharma"
            value={data.adminName}
            onChange={(e) => onChange({ ...data, adminName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="create-admin-email" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
            <Mail size={18} strokeWidth={2} className="text-purple-text" />
            <span>Admin Email (Login Identity)</span> <span className="text-danger-text">*</span>
          </label>
          <input
            id="create-admin-email"
            data-testid="superadmin_libraries_overview-create-admin-email-input"
            maxLength={254}
            type="email"
            required
            placeholder="admin@apexlibrary.in"
            value={data.adminEmail}
            onChange={(e) => onChange({ ...data, adminEmail: e.target.value })}
            aria-invalid={emailInvalid}
            className={INPUT_CLS}
          />
          {emailInvalid && (
            <p className="text-xs text-danger-text mt-1 font-medium" role="alert">
              Enter a valid email address (e.g. name@domain.com).
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="create-admin-mobile" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
            <Phone size={18} strokeWidth={2} className="text-purple-text" />
            <span>Mobile Number</span>
          </label>
          <input
            id="create-admin-mobile"
            maxLength={24}
            type="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            value={data.mobileNumber}
            onChange={(e) => onChange({ ...data, mobileNumber: e.target.value.replace(/[^0-9+\-\s()]/g, '') })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <span className={LABEL_CLS}>Internal Username</span>
          <div className="rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-text-secondary">
            Auto-generated from email by backend. Admin logs in strictly with <strong className="text-text-primary">Email + Password</strong>.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <span className={LABEL_CLS}>Role Permission</span>
          <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border bg-purple-bg text-purple-text text-xs font-bold">
            <ShieldCheck size={18} strokeWidth={2} />
            <span>Library Admin (Full Workspace Authority)</span>
          </div>
        </div>

        <div>
          <span className={LABEL_CLS}>Initial Admin Status</span>
          <div
            data-testid="superadmin_libraries_overview-create-admin-status-badge"
            className="flex items-center gap-2 p-2.5 rounded-xl border border-border bg-success-bg text-success-text text-xs font-bold"
          >
            <CheckCircle2 size={18} strokeWidth={2} className="shrink-0" />
            <span>Active (Password reset required on first login)</span>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="create-admin-password" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
            <KeyRound size={18} strokeWidth={2} className="text-purple-text" />
            <span>Temporary Password</span>
          </label>
          <button
            type="button"
            onClick={handleGenerateTempPassword}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-text hover:underline cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} />
            <span>Generate Password</span>
          </button>
        </div>
        <div className="relative">
          <input
            id="create-admin-password"
            data-testid="superadmin_libraries_overview-create-admin-password-input"
            maxLength={64}
            type={showPassword ? 'text' : 'password'}
            placeholder="Optional: set initial temporary password (min 12 chars)"
            value={data.tempPassword ?? ''}
            onChange={(e) => onChange({ ...data, tempPassword: e.target.value })}
            aria-invalid={passwordTooShort}
            className={`${INPUT_CLS} pe-10 font-mono`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute end-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 cursor-pointer min-h-9 min-w-9 flex items-center justify-center"
          >
            {showPassword ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
          </button>
        </div>
        {passwordTooShort && (
          <p className="text-xs text-danger-text mt-1 font-medium" role="alert">
            Temporary password must be at least 12 characters when provided.
          </p>
        )}
        <p className="text-xs text-text-secondary mt-1">
          When provided, the login account is created immediately in <code className="font-mono text-text-primary">public.users</code> with <code className="font-mono text-text-primary">is_temporary_password = true</code>.
        </p>
      </div>

      <div className="p-4 rounded-xl border border-border bg-surface flex flex-wrap items-center justify-between gap-2 text-xs">
        <label className="flex items-center gap-2 cursor-pointer text-text-primary font-medium min-h-11">
          <input id="sup-libraries-create-step-admin-checkbox" name="sup-libraries-create-step-admin-checkbox"
            type="checkbox"
            checked={data.mfaEnforced}
            onChange={(e) => onChange({ ...data, mfaEnforced: e.target.checked })}
            className="rounded border-border text-primary-text focus:ring-focus-ring w-4 h-4 cursor-pointer"
          />
          <span>Enforce Multi-Factor Authentication (MFA) Policy</span>
        </label>
        <span className="text-xs font-bold text-success-text uppercase tracking-wider">Enterprise Security</span>
      </div>
    </div>
  );
}
