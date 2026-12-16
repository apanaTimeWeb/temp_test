'use client';

/** Responsibility: Superadmin Security Policy Panels; renders Zod/RHF-persisted login security policy controls and database-backed locked accounts management. */
import { useSuperadminSecurityLoginSecurityValidationMessage } from '@/app/frontend_superadmin/superadmin_security/security_login_security/hooks/useSuperadminSecurityLoginSecurityValidationMessage';
import { ShieldAlert, Clock, LogOut, ShieldCheck, Mail, Zap, Globe2, KeyRound, Timer } from 'lucide-react';
import type { SuperadminSecurityPolicyPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityPolicyPanelsComponentTypes';
import SuperadminSecurityLoginSecurityLockedAccountsTable from '@/app/frontend_superadmin/superadmin_security/security_login_security/components/SuperadminSecurityLoginSecurityLockedAccountsTable';

export default function SuperadminSecurityLoginSecurityPolicyPanels({
  activeTab,
  loginRegister,
  loginErrors,
  watchedValues,
  setPolicyValue,
  saving = false,
  handleSave,
  lockedAccounts,
  lockedTotal,
  lockedPage,
  lockedPageSize,
  onLockedPageChange,
  onLockedPageSizeChange,
  unlockingId,
  sendingRecoveryId,
  onUnlockAccount,
  onSendRecoveryLink,
}: SuperadminSecurityPolicyPanelsProps) {
  const translateValidationMessage = useSuperadminSecurityLoginSecurityValidationMessage();

  if (activeTab !== 'Login Security') return null;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl space-y-5 motion-safe:animate-fade-in motion-reduce:animate-none">
      {/* 1. Header & Posture */}
      <div className="border-b border-border pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-text-primary mb-1 flex items-center gap-2">
            <ShieldAlert size={20} className="shrink-0 text-warning-text" />
            <span>Login Security, Rate Limiting &amp; Account Protection</span>
          </h2>
          <p className="text-xs text-text-secondary">
            Defend administrative and staff portals against credential stuffing, brute-force attacks, and session hijacking.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-warning bg-warning-bg px-3 py-1 text-xs font-semibold text-warning-text shrink-0 self-start sm:self-auto">
          <Zap size={13} /> Active Brute-Force Shields
        </span>
      </div>

      {/* 2. Brute Force Protection & Progressive Delay */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
          Rate Limiting &amp; Brute-Force Defense
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border border-border bg-surface rounded-2xl shadow-card">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="security-max-failed-attempts" className="text-xs font-semibold text-text-primary">
              Max Failed Attempts (Before Lockout)
            </label>
            <input
              id="security-max-failed-attempts"
              type="number"
              min={1}
              max={20}
              className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
              {...loginRegister('maxFailed', { valueAsNumber: true })}
              data-testid="superadmin-login-security-max-failed"
            />
            {loginErrors.maxFailed?.message && (
              <p className="text-xs text-danger-text font-medium">
                {translateValidationMessage(loginErrors.maxFailed.message)}
              </p>
            )}
            <p className="text-xs text-text-secondary">Triggers account lockout after consecutive failures</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="security-lock-duration" className="text-xs font-semibold text-text-primary">
              Account Lockout Duration (Minutes)
            </label>
            <input
              id="security-lock-duration"
              type="number"
              min={1}
              max={1440}
              className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
              {...loginRegister('lockDuration', { valueAsNumber: true })}
              data-testid="superadmin-login-security-lock-duration"
            />
            {loginErrors.lockDuration?.message && (
              <p className="text-xs text-danger-text font-medium">
                {translateValidationMessage(loginErrors.lockDuration.message)}
              </p>
            )}
            <p className="text-xs text-text-secondary">Auto-unlocks after timeout or SuperAdmin approval</p>
          </div>
        </div>

        {/* Behavioral Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border bg-surface">
            <div className="min-w-0">
              <p className="text-xs font-bold text-text-primary">Progressive Backoff Delay</p>
              <p className="text-xs text-text-secondary">Adds 2s, 5s delay on retries</p>
            </div>
            <input
              type="checkbox"
              aria-label="Progressive Backoff Delay"
              {...loginRegister('progressiveDelay')}
              className="h-4 w-4 shrink-0 rounded accent-primary cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border bg-surface">
            <div className="min-w-0">
              <p className="text-xs font-bold text-text-primary">IP Auto-Quarantine (WAF)</p>
              <p className="text-xs text-text-secondary">Blocks IP after 10 failed logins</p>
            </div>
            <input
              type="checkbox"
              aria-label="IP Auto-Quarantine (WAF)"
              {...loginRegister('ipAutoQuarantine')}
              className="h-4 w-4 shrink-0 rounded accent-primary cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border bg-surface">
            <div className="min-w-0">
              <p className="text-xs font-bold text-text-primary">Trigger CAPTCHA Challenge</p>
              <p className="text-xs text-text-secondary">After 3 invalid attempts</p>
            </div>
            <input
              type="checkbox"
              aria-label="Trigger CAPTCHA Challenge"
              {...loginRegister('captchaTrigger')}
              className="h-4 w-4 shrink-0 rounded accent-primary cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* 3. Session Lifecycle & Inactive Timeout */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
          <Clock size={16} className="text-info-text" />
          <span>Session Lifecycle &amp; Inactive Timeout</span>
        </h3>
        <div className="p-4 border border-border bg-surface rounded-2xl shadow-card space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="security-session-timeout" className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                <Timer size={14} className="text-info-text" />
                <span>Inactive Session Timeout (Minutes)</span>
              </label>
              <input
                id="security-session-timeout"
                type="number"
                min={1}
                max={10080}
                className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                {...loginRegister('sessionTimeout', { valueAsNumber: true })}
                data-testid="superadmin-login-security-session-timeout"
              />
              {loginErrors.sessionTimeout?.message && (
                <p className="text-xs text-danger-text font-medium">
                  {translateValidationMessage(loginErrors.sessionTimeout.message)}
                </p>
              )}
              <p className="text-xs text-text-secondary">Idle screens auto-lock and blur after timeout</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="security-reset-token-expiry" className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                <KeyRound size={14} className="text-info-text" />
                <span>Password Reset Link Expiry (Minutes)</span>
              </label>
              <input
                id="security-reset-token-expiry"
                type="number"
                min={5}
                max={60}
                className="rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                {...loginRegister('resetTokenExpiryMins', { valueAsNumber: true })}
              />
              {loginErrors.resetTokenExpiryMins?.message && (
                <p className="text-xs text-danger-text font-medium">
                  {translateValidationMessage(loginErrors.resetTokenExpiryMins.message)}
                </p>
              )}
              <p className="text-xs text-text-secondary">Single-use cryptographically sealed tokens</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border">
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-2 min-w-0">
                <LogOut size={16} className="shrink-0 text-danger-text" />
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-text-primary">Force Logout on Password Reset</h4>
                  <p className="text-xs text-text-secondary">Instantly revokes all active refresh tokens</p>
                </div>
              </div>
              <label className="sa-toggle cursor-pointer shrink-0">
                <input
                  id="security-force-logout"
                  type="checkbox"
                  {...loginRegister('forceLogout')}
                  data-testid="superadmin-login-security-force-logout"
                />
                <span className="sa-slider"></span>
              </label>
            </div>
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck size={16} className="shrink-0 text-primary-text" />
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-text-primary">Single Concurrent SuperAdmin Session</h4>
                  <p className="text-xs text-text-secondary">Terminates older login on new device</p>
                </div>
              </div>
              <label className="sa-toggle cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  aria-label="Single Concurrent SuperAdmin Session"
                  {...loginRegister('singleConcurrentSession')}
                />
                <span className="sa-slider"></span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Admin Invitation & Suspicious Login Detection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 border border-border bg-surface rounded-2xl shadow-card space-y-2">
          <div className="flex items-center gap-2">
            <Mail size={16} className="text-primary-text" />
            <h4 className="text-xs sm:text-sm font-bold text-text-primary">Admin Invitation Link Expiry</h4>
          </div>
          <p className="text-xs text-text-secondary">
            Invitation links sent to new Library Admins or staff automatically expire to prevent email snooping.
          </p>
          <div className="flex items-center gap-2 pt-1">
            {([24, 48, 72] as const).map((hours) => (
              <button
                key={hours}
                type="button"
                onClick={() => setPolicyValue('inviteExpiryHours', hours, { shouldDirty: true, shouldValidate: true })}
                className={`flex-1 py-1.5 text-xs font-bold rounded-xl border motion-safe:transition-all cursor-pointer ${
                  watchedValues.inviteExpiryHours === hours
                    ? 'border-border-focus bg-primary-subtle text-primary-text shadow-sm'
                    : 'border-border bg-card text-text-secondary hover:text-text-primary'
                }`}
              >
                {hours} Hours
              </button>
            ))}
          </div>
        </div>
        <div className="p-4 border border-border bg-surface rounded-2xl shadow-card space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Globe2 size={16} className="shrink-0 text-info-text" />
              <h4 className="text-xs sm:text-sm font-bold text-text-primary">Suspicious Login &amp; Travel Detection</h4>
            </div>
            <label className="sa-toggle cursor-pointer shrink-0">
              <input
                type="checkbox"
                aria-label="Suspicious Login & Travel Detection"
                {...loginRegister('suspiciousTravelAlert')}
              />
              <span className="sa-slider"></span>
            </label>
          </div>
          <p className="text-xs text-text-secondary">
            Analyzes geo-velocity (impossible travel), unrecognized ASN networks, and new device fingerprints. Suspicious sessions trigger immediate step-up auth and email notification.
          </p>
        </div>
      </div>

      {/* 5. Account Lockout & Recovery Manager Table */}
      <SuperadminSecurityLoginSecurityLockedAccountsTable
        lockedAccounts={lockedAccounts}
        totalItems={lockedTotal}
        page={lockedPage}
        pageSize={lockedPageSize}
        onPageChange={onLockedPageChange}
        onPageSizeChange={onLockedPageSizeChange}
        unlockingId={unlockingId}
        sendingRecoveryId={sendingRecoveryId}
        onUnlockAccount={onUnlockAccount}
        onSendRecoveryLink={onSendRecoveryLink}
      />

      {/* 6. Save Button */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-6 py-2.5 text-xs sm:text-sm font-bold text-on-primary shadow-card motion-safe:transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          data-testid="superadmin-login-security-save-rules-button"
        >
          <ShieldCheck size={16} />
          <span>{saving ? 'Saving...' : 'Save Login Security & Rate Limiting Rules'}</span>
        </button>
      </div>
    </div>
  );
}
