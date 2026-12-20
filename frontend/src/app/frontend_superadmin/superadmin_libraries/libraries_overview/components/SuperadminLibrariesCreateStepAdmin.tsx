'use client';
/** Responsibility: Step B of Library Creation Wizard; provisions the main library admin account with zero-knowledge invitation tokens and mandatory MFA. */
import { useState } from 'react';
import { CheckCircle2, UserCheck, ShieldCheck, Mail, Phone, KeyRound, Eye, EyeOff, RefreshCw } from 'lucide-react';
import type { LibraryMainAdminAccount } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface StepAdminProps {
  data: LibraryMainAdminAccount;
  onChange: (updated: LibraryMainAdminAccount) => void;
  defaultEmail?: string;
  defaultOwner?: string;
}

const INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring';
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
    if (!data.adminName && defaultOwner) {
      data.adminName = defaultOwner;
    }
    if (!data.adminEmail && defaultEmail) {
      data.adminEmail = defaultEmail;
    }
    const derivedLoginId = (data.adminEmail || defaultEmail || 'admin')
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '');
    const idSuffix =
      globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 4) ?? String(Date.now()).slice(-4);
    onChange({
      ...data,
      adminName: data.adminName || defaultOwner || '',
      adminEmail: data.adminEmail || defaultEmail || '',
      loginId: derivedLoginId || `admin_${idSuffix}`,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <UserCheck size={18} className="text-purple-text" />
          <h3 className="text-sm font-bold text-text-primary">Section B: Main Admin Account Creation</h3>
        </div>
        {(defaultOwner || defaultEmail) && (
          <button
            type="button"
            onClick={handleAutoFillFromOwner}
            className="text-xs font-bold text-purple-text hover:underline flex items-center gap-1 cursor-pointer"
          >
            <CheckCircle2 size={12} className="text-success-text" />
            <span>Copy From Owner Details</span>
          </button>
        )}
      </div>

      {/* Row 1: Admin Name and Email */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="create-admin-name" className={LABEL_CLS}>
            Admin Full Name <span className="text-danger-text">*</span>
          </label>
          <input id="create-admin-name" maxLength={100}
            type="text"
            required
            placeholder="e.g. Rajesh Sharma"
            value={data.adminName}
            onChange={(e) => onChange({ ...data, adminName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="create-admin-email" className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
            <Mail size={11} className="text-purple-text" />
            <span>Admin Email (Login Identity)</span> <span className="text-danger-text">*</span>
          </label>
          <input id="create-admin-email" maxLength={254}
            type="email"
            required
            placeholder="admin@apexlibrary.in"
            value={data.adminEmail}
            onChange={(e) => onChange({ ...data, adminEmail: e.target.value })}
            aria-invalid={Boolean(data.adminEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.adminEmail.trim()))}
            className={INPUT_CLS}
          />
          {data.adminEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.adminEmail.trim()) && (
            <p className="text-xs text-danger-text mt-1 font-medium" role="alert">
              Enter a valid email address (e.g. name@domain.com).
            </p>
          )}
        </div>
      </div>

      {/* Row 2: Mobile Number and Login ID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
            <Phone size={11} className="text-purple-text" />
            <span>Mobile Number (Verification)</span> <span className="text-danger-text">*</span>
          </label>
          <input maxLength={15}
            type="tel"
            inputMode="tel"
            pattern="^[0-9+\-\s()]{7,15}$"
            required
            placeholder="+91 98765 43210"
            value={data.mobileNumber}
            onChange={(e) => onChange({ ...data, mobileNumber: e.target.value.replace(/[^0-9+\-\s()]/g, '') })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="create-admin-login-id" className={LABEL_CLS}>
            Unique Login ID <span className="text-danger-text">*</span>
          </label>
          <input id="create-admin-login-id" maxLength={30}
            type="text"
            required
            placeholder="e.g. rajesh_apex"
            value={data.loginId}
            onChange={(e) => onChange({ ...data, loginId: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
            className={`${INPUT_CLS} font-mono font-bold text-purple-text`}
          />
        </div>
      </div>

      {/* Row 3: Role and Account Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={LABEL_CLS}>Role Permission</label>
          <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border bg-purple-bg text-purple-text text-xs font-bold">
            <ShieldCheck size={16} />
            <span>Library Admin (Full Workspace Authority)</span>
          </div>
        </div>

        <div>
          <label className={LABEL_CLS}>Initial Admin Status</label>
          <select
            value={data.status}
            onChange={(e) => onChange({ ...data, status: e.target.value as 'Invited' | 'Active' | 'Suspended' })}
            className={`${INPUT_CLS} cursor-pointer`}
          >
            <option value="Invited">Invited (Awaiting Password & MFA Setup)</option>
            <option value="Active">Active (Provisioned)</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Row 4: Temporary Password */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="flex items-center gap-1 text-xs font-semibold text-text-secondary">
            <KeyRound size={11} className="text-purple-text" />
            <span>Temporary Password</span>
          </label>
          <button
            type="button"
            onClick={handleGenerateTempPassword}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary-text hover:underline cursor-pointer"
          >
            <RefreshCw size={11} />
            <span>Generate Password</span>
          </button>
        </div>
        <div className="relative">
          <input
            maxLength={64}
            type={showPassword ? 'text' : 'password'}
            placeholder="Optional: set initial temporary password (min 8 chars)"
            value={data.tempPassword ?? ''}
            onChange={(e) => onChange({ ...data, tempPassword: e.target.value })}
            className={`${INPUT_CLS} pr-10 font-mono`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 cursor-pointer"
          >
            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
        <p className="text-xs text-text-secondary mt-1">
          When set, the Main Admin account is created immediately in Users Directory and forced to reset this password on first login.
        </p>
      </div>

      {/* Security Architecture Recommendation Callout */}
      <div className="p-4 rounded-xl border border-border bg-surface space-y-2">
        <div className="flex items-center gap-2 text-primary-text font-bold text-xs">
          <KeyRound size={15} />
          <span>Zero-Knowledge Secure Invitation Protocol</span>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">
          As recommended, SuperAdmin does NOT set a permanent plain-text password. The platform generates an encrypted single-use onboarding token. The Admin receives the invite, securely chooses their private credentials, and completes multi-factor enrollment.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-text-primary font-medium">
            <input
              type="checkbox"
              checked={data.mfaEnforced}
              onChange={(e) => onChange({ ...data, mfaEnforced: e.target.checked })}
              className="rounded border-border text-primary-text focus:ring-focus-ring w-4 h-4 cursor-pointer"
            />
            <span>Enforce Mandatory Multi-Factor Authentication (MFA)</span>
          </label>
          <span className="text-xs font-bold text-success-text uppercase tracking-wider">Enterprise Security</span>
        </div>
      </div>
    </div>
  );
}
