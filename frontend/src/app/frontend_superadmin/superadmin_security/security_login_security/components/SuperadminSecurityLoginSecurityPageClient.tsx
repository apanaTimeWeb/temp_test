'use client';

/** Responsibility: renders the superadmin_security Login Security route UI; delegates data & mutations to useSuperadminSecurityLoginSecurity. */
import { useState } from 'react';
import { ShieldAlert, AlertCircle, Lock, ShieldCheck, Timer, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SuperadminSecurityLoginSecurityListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_login_security/components/SuperadminSecurityLoginSecurityListSkeleton';
import SuperadminSecurityLoginSecurityPolicyPanels from '@/app/frontend_superadmin/superadmin_security/security_login_security/components/SuperadminSecurityLoginSecurityPolicyPanels';
import SuperadminSecurityLoginSecuritySectionBoundary from '@/app/frontend_superadmin/superadmin_security/security_login_security/components/SuperadminSecurityLoginSecuritySectionBoundary';
import { useSuperadminSecurityLoginSecurity } from '@/app/frontend_superadmin/superadmin_security/security_login_security/hooks/useSuperadminSecurityLoginSecurity';

export default function SuperadminSecurityLoginSecurityPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [activeTab] = useState('Login Security');
  const {
    loading,
    isRefreshing,
    saving,
    errorMessage,
    loginForm,
    watchedValues,
    handleSave,
    lockedAccounts,
    lockedTotal,
    lockedPage,
    setLockedPage,
    lockedPageSize,
    setLockedPageSize,
    unlockingId,
    sendingRecoveryId,
    handleUnlockAccount,
    handleSendRecoveryLink,
    refetch,
  } = useSuperadminSecurityLoginSecurity();

  if (loading) {
    return <SuperadminSecurityLoginSecurityListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {errorMessage && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
          role="alert"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 leading-relaxed">{tCopy('COPY.LOGIN_SEC_LOAD_ERROR')}</p>
        </div>
      )}

      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-warning-border bg-warning-bg text-warning-text">
                <Lock size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                Login Security &amp; Authentication Controls
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-warning-border bg-warning-bg px-3 py-1 text-xs font-semibold text-warning-text">
                <span className="h-1.5 w-1.5 rounded-full bg-warning motion-safe:animate-pulse" />
                Protection Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              Multi-tier login defenses, progressive credential delay algorithms, and suspicious login lockout policies across administrative tiers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2 text-xs font-bold text-danger-text">
              <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
              <span>{tCopy('COPY.CRITICAL_ZONE_SUPERADMIN_ONLY')}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-success-border bg-success-bg px-3.5 py-2 text-xs font-bold text-success-text">
              <ShieldCheck size={15} className="shrink-0" aria-hidden="true" />
              <span>Max {watchedValues.maxFailed ?? 5} Retries Enforced</span>
            </div>
            <button
              type="button"
              onClick={refetch}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3.5 py-2 text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Brute-Force Shield</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-warning-border bg-warning-bg text-warning-text">
              <Lock size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-warning-text tabular-nums">
            {watchedValues.progressiveDelay ? 'Enforcing' : 'Standard'}
          </div>
          <div className="text-xs text-text-secondary mt-1">Progressive IP delay policy</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Lockout Threshold</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-danger-border bg-danger-bg text-danger-text">
              <ShieldAlert size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-danger-text tabular-nums">
            {watchedValues.maxFailed ?? 5} Retries
          </div>
          <div className="text-xs text-text-secondary mt-1">
            {watchedValues.lockDuration ?? 15}-min auto account lockout
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Session Inactivity</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
              <Timer size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-primary-text tabular-nums">
            {watchedValues.sessionTimeout ?? 60} Mins
          </div>
          <div className="text-xs text-text-secondary mt-1">Idle token invalidation</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Locked Accounts</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-success-border bg-success-bg text-success-text">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-success-text tabular-nums">{lockedTotal}</div>
          <div className="text-xs text-text-secondary mt-1">Accounts pending unlock/recovery</div>
        </div>
      </div>

      {/* Content Card */}
      <div
        className="rounded-2xl border border-border bg-card shadow-card overflow-hidden min-h-[420px] flex flex-col"
        aria-label="Login Security Settings"
        tabIndex={0}
      >
        <SuperadminSecurityLoginSecuritySectionBoundary title="Login security policy panel could not be displayed.">
          <SuperadminSecurityLoginSecurityPolicyPanels
            activeTab={activeTab}
            loginRegister={loginForm.register}
            loginErrors={loginForm.formState.errors}
            watchedValues={watchedValues}
            setPolicyValue={loginForm.setValue}
            saving={saving}
            handleSave={handleSave}
            lockedAccounts={lockedAccounts}
            lockedTotal={lockedTotal}
            lockedPage={lockedPage}
            lockedPageSize={lockedPageSize}
            onLockedPageChange={(nextZeroIndexed) => setLockedPage(nextZeroIndexed + 1)}
            onLockedPageSizeChange={setLockedPageSize}
            unlockingId={unlockingId}
            sendingRecoveryId={sendingRecoveryId}
            onUnlockAccount={handleUnlockAccount}
            onSendRecoveryLink={handleSendRecoveryLink}
          />
        </SuperadminSecurityLoginSecuritySectionBoundary>
      </div>
    </div>
  );
}
