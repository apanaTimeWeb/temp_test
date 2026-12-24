// components/SuperadminSecurityOverviewGovernanceCard.tsx
// RESPONSIBILITY: Display SuperAdmin governance rules, dual-approval workflow, emergency break-glass accounts, and controlled impersonation.
'use client';

import { AlertCircle, Clock, Eye, Key, Lock, Shield, UserCheck, Users } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { useSuperadminSecurityGovernance } from '@/app/frontend_superadmin/superadmin_security/security_overview/hooks/useSuperadminSecurityGovernance';

export const SuperadminSecurityOverviewGovernanceCard: React.FC = () => {
  const {
    admins,
    isLoadingAdmins,
    adminsError,
    impersonateTarget,
    setImpersonateTarget,
    startSession,
    isStartingSession,
  } = useSuperadminSecurityGovernance();
  const [impersonateDuration, setImpersonateDuration] = useState('15');
  const [isReadOnly, setIsReadOnly] = useState(true);
  const [mandatoryReason, setMandatoryReason] = useState('');

  const emergencyAccounts = [
    {
      email: 'breakglass.primary@libraryos.internal',
      role: 'Emergency Root SuperAdmin',
      status: 'Protected / Immutable',
      keyFingerprint: 'SHA256:8f9a••••••••901c',
    },
    {
      email: 'breakglass.secondary@libraryos.internal',
      role: 'Emergency Backup SuperAdmin',
      status: 'Protected / Immutable',
      keyFingerprint: 'SHA256:77bc••••••••551d',
    },
  ];

  const handleStartImpersonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!impersonateTarget) {
      toast.error('Select a live admin or manager account from PostgreSQL first.', {
        id: 'superadmin:security_overview:impersonate-target-error',
      });
      return;
    }
    if (!mandatoryReason.trim() || mandatoryReason.trim().length < 10) {
      toast.error('Audit Compliance: Mandatory reason (minimum 10 characters) is required to impersonate.', {
        id: 'superadmin:security_overview:impersonate-reason-error',
      });
      const reasonInput = document.getElementById('impersonate-mandatory-reason');
      if (reasonInput) {
        reasonInput.setAttribute('aria-invalid', 'true');
        reasonInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        reasonInput.focus({ preventScroll: true });
      }
      return;
    }
    try {
      await startSession({
        durationMinutes: Number(impersonateDuration) || 15,
        readOnly: isReadOnly,
        reason: mandatoryReason.trim(),
      });
      setMandatoryReason('');
    } catch {
      // Error surfaced cleanly by mutation hook toast
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-bg text-warning-text border border-warning">
            <Shield size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-text-primary flex flex-wrap items-center gap-2">
              <span>SuperAdmin Governance &amp; Four-Eyes Safeguards</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-warning-bg text-warning-text border border-warning font-semibold">
                Controlled Authority Protocol
              </span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Dual-authorization for SuperAdmin removals, break-glass emergency accounts, and read-only impersonation controls
            </p>
          </div>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-xl bg-warning-bg text-warning-text border border-warning shrink-0 self-start sm:self-auto">
          Zero-Lockout Invariant: Enforced
        </span>
      </div>

      {/* Governance Invariant Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
          <div className="font-semibold text-text-primary flex items-center gap-1.5">
            <Users size={14} className="text-warning-text" />
            <span>Dual-Authorization Law</span>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            No single SuperAdmin can delete or demote another SuperAdmin without secondary approval from a second verified SuperAdmin.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
          <div className="font-semibold text-text-primary flex items-center gap-1.5">
            <Key size={14} className="text-purple-text" />
            <span>2 Emergency Accounts</span>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            System maintains 2 protected hardware break-glass accounts that cannot be deleted or locked under any circumstance.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
          <div className="font-semibold text-text-primary flex items-center gap-1.5">
            <Lock size={14} className="text-success-text" />
            <span>Step-Up Authentication</span>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            MFA re-verification required for permission escalations, tenant deletions, and master payment gateway changes.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
          <div className="font-semibold text-text-primary flex items-center gap-1.5">
            <AlertCircle size={14} className="text-danger-text" />
            <span>Last Admin Invariant</span>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            Backend hard-rejects any mutation that would delete or disable the last remaining active SuperAdmin account.
          </p>
        </div>
      </div>

      {/* Break-glass accounts table & Time-limited Impersonation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
        {/* Break-glass accounts */}
        <div className="rounded-xl border border-border bg-surface p-4 space-y-2.5 text-xs">
          <span className="font-semibold text-text-primary flex items-center gap-1.5">
            <UserCheck size={14} className="text-success-text" />
            Hardware Break-Glass Emergency Accounts (Read-Only Status)
          </span>
          <div className="space-y-2">
            {emergencyAccounts.map((acc) => (
              <div
                key={acc.email}
                className="rounded-lg border border-border bg-card p-2.5 flex items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <span className="font-mono font-semibold text-text-primary text-xs block truncate">{acc.email}</span>
                  <span className="text-xs text-text-secondary">FP: {acc.keyFingerprint}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-success shrink-0">
                  {acc.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Impersonation Controls Form */}
        <form onSubmit={(e) => void handleStartImpersonation(e)} className="rounded-xl border border-border bg-surface p-4 space-y-2.5 text-xs">
          <span className="font-semibold text-text-primary flex items-center gap-1.5">
            <Eye size={14} className="text-primary-text" />
            Time-Limited &amp; Logged Admin Impersonation
          </span>

          {adminsError && (
            <div role="alert" className="rounded-lg border border-danger bg-danger-bg px-2.5 py-1.5 text-xs text-danger-text">
              {adminsError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label htmlFor="impersonate-target-admin" className="block text-text-secondary mb-1 text-xs">Target Admin Account</label>
              <select
                id="impersonate-target-admin"
                name="impersonateTarget"
                aria-label="Target Admin Account"
                value={impersonateTarget}
                onChange={(e) => setImpersonateTarget(e.target.value)}
                disabled={isLoadingAdmins || admins.length === 0}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-2.5 py-2 text-xs text-text-primary font-mono focus:outline-none focus:border-border-focus"
              >
                {admins.length === 0 ? (
                  <option value="">
                    {isLoadingAdmins ? 'Loading directory admins...' : 'No active admin accounts found'}
                  </option>
                ) : (
                  admins.map((admin) => (
                    <option key={admin.id} value={admin.email}>
                      {admin.email} ({admin.role} · {admin.branch})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="impersonate-duration" className="block text-text-secondary mb-1 text-xs">Session Duration (Max 60m)</label>
              <select
                id="impersonate-duration"
                name="impersonateDuration"
                aria-label="Session Duration"
                value={impersonateDuration}
                onChange={(e) => setImpersonateDuration(e.target.value)}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-2.5 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
              >
                <option value="15">15 Minutes (Default)</option>
                <option value="30">30 Minutes</option>
                <option value="60">60 Minutes (Requires VP Approval)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex min-h-11 items-center gap-2 cursor-pointer text-xs">
              <input
                id="impersonate-read-only"
                name="impersonateReadOnly"
                type="checkbox"
                checked={isReadOnly}
                onChange={(e) => setIsReadOnly(e.target.checked)}
                className="rounded border-border text-primary-text focus:ring-focus-ring"
              />
              <span className="font-semibold text-text-primary">Enforce Read-Only Mode (Recommended)</span>
            </label>
            <span className="text-xs text-text-secondary flex items-center gap-1">
              <Clock size={11} /> Auto-terminates after {impersonateDuration}m
            </span>
          </div>

          <div>
            <label htmlFor="impersonate-mandatory-reason" className="block text-text-secondary mb-1 text-xs">
              Mandatory Business Reason (Logged to Immutable Audit Trail)
            </label>
            <input id="impersonate-mandatory-reason" name="impersonateReason" maxLength={250}
              type="text"
              required
              value={mandatoryReason}
              onChange={(e) => {
                setMandatoryReason(e.target.value);
                e.currentTarget.removeAttribute('aria-invalid');
              }}
              placeholder="e.g. Investigating membership invoice mismatch ticket #9921"
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            />
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              disabled={isStartingSession || isLoadingAdmins || !impersonateTarget}
              className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-xs shadow-sm motion-safe:transition-all cursor-pointer motion-safe:active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Eye size={13} aria-hidden="true" />
              <span>{isStartingSession ? 'Authorizing Session...' : 'Start Impersonation Session'}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
