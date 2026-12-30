'use client';

/** Responsibility: renders the superadmin_security MFA route UI; delegates data & mutations to useSuperadminSecurityMfa. */
import { useState } from 'react';
import { ShieldAlert, AlertCircle, Fingerprint, ShieldCheck, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SuperadminSecurityMfaListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaListSkeleton';
import SuperadminSecurityMfaPolicyPanels from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaPolicyPanels';
import { SuperadminSecurityMfaSelfEnrollmentCard } from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaSelfEnrollmentCard';
import SuperadminSecurityMfaSectionBoundary from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaSectionBoundary';
import { useSuperadminSecurityMfa } from '@/app/frontend_superadmin/superadmin_security/security_mfa/hooks/useSuperadminSecurityMfa';

export default function SuperadminSecurityMfaPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [activeTab] = useState('2FA & MFA');
  const {
    loading,
    isRefreshing,
    saving,
    regeneratingCodes,
    testingAccountId,
    errorMessage,
    twoFA,
    enrollmentAccounts,
    enrollmentTotal,
    enrollmentPage,
    setEnrollmentPage,
    enrollmentPageSize,
    setEnrollmentPageSize,
    enrollmentRole,
    setEnrollmentRole,
    enrollmentSearch,
    setEnrollmentSearch,
    handleToggleMfa,
    handleSelectMethod,
    handleToggleEnforceSuperadmin,
    handleToggleRequireAdmins,
    handleToggleStepUp,
    handleGenerateRecoveryCodes,
    handleTestAuth,
    handleSave,
    refetch,
  } = useSuperadminSecurityMfa();

  if (loading) {
    return <SuperadminSecurityMfaListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {errorMessage && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text"
          role="alert"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 leading-relaxed">{tCopy('COPY.MFA_LOAD_ERROR')}</p>
        </div>
      )}

      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-success bg-success-bg text-success-text">
                <Fingerprint size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                Multi-Factor Authentication (MFA / 2FA)
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                {twoFA.enabled ? 'MFA Enforced' : 'MFA Optional'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              FIPS 140-2 Level 2 compliant Time-based One-Time Password (TOTP) enforcement, biometric passkeys, and break-glass emergency keys.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-danger bg-danger-bg px-3.5 py-2 text-xs font-bold text-danger-text">
              <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
              <span>{tCopy('COPY.CRITICAL_ZONE_SUPERADMIN_ONLY')}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-bold text-success-text">
              <ShieldCheck size={15} className="shrink-0" aria-hidden="true" />
              <span>{twoFA.method}</span>
            </div>
            <button
              type="button"
              onClick={refetch}
              disabled={isRefreshing}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3.5 py-2 text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">SuperAdmin MFA</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-success bg-success-bg text-success-text">
              <Fingerprint size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-success-text tabular-nums">
            {twoFA.enabled && twoFA.enforceSuperadminsOnly
              ? 'Mandatory'
              : twoFA.enforceSuperadminsOnly
                ? 'Off (Pending)'
                : 'Optional'}
          </div>
          <div className="text-xs text-text-secondary mt-1">
            {twoFA.enabled && twoFA.enforceSuperadminsOnly
              ? 'Enforced for all SuperAdmins'
              : twoFA.enforceSuperadminsOnly
                ? 'Global MFA master toggle is off'
                : 'Enrollment optional for SuperAdmins'}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Library Admin Policy</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-info-text tabular-nums">
            {twoFA.requireForAdmins ? 'Active' : 'Optional'}
          </div>
          <div className="text-xs text-text-secondary mt-1">{twoFA.graceLogins} grace login(s) allowed</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Step-Up Auth</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text">
              <ShieldAlert size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-purple-text tabular-nums">
            {twoFA.stepUpAuth ? 'Required' : 'Bypassed'}
          </div>
          <div className="text-xs text-text-secondary mt-1">Guards destructive mutations</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Break-Glass Codes</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-warning bg-warning-bg text-warning-text">
              <AlertCircle size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-warning-text tabular-nums">
            {twoFA.recoveryCodes.length} Keys
          </div>
          <div className="text-xs text-text-secondary mt-1">Single-use emergency codes</div>
        </div>
      </div>

      <SuperadminSecurityMfaSelfEnrollmentCard />

      {/* Content */}
      <div
        className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden min-h-[420px] flex flex-col"
        role="region"
        aria-label="2FA and MFA Settings"
      >
        <SuperadminSecurityMfaSectionBoundary title="MFA settings panel could not be displayed.">
          <SuperadminSecurityMfaPolicyPanels
            activeTab={activeTab}
            twoFA={twoFA}
            saving={saving}
            regeneratingCodes={regeneratingCodes}
            onToggleMfa={handleToggleMfa}
            onSelectMethod={handleSelectMethod}
            onToggleEnforceSuperadmin={handleToggleEnforceSuperadmin}
            onToggleRequireAdmins={handleToggleRequireAdmins}
            onToggleStepUp={handleToggleStepUp}
            onGenerateRecoveryCodes={handleGenerateRecoveryCodes}
            enrollmentAccounts={enrollmentAccounts}
            enrollmentTotal={enrollmentTotal}
            enrollmentPage={enrollmentPage}
            enrollmentPageSize={enrollmentPageSize}
            enrollmentSearch={enrollmentSearch}
            enrollmentRole={enrollmentRole}
            testingAccountId={testingAccountId}
            onEnrollmentSearchChange={setEnrollmentSearch}
            onEnrollmentRoleChange={setEnrollmentRole}
            onEnrollmentPageChange={(nextZeroIndexed) => setEnrollmentPage(nextZeroIndexed + 1)}
            onEnrollmentPageSizeChange={setEnrollmentPageSize}
            onTestAuth={handleTestAuth}
            handleSave={handleSave}
          />
        </SuperadminSecurityMfaSectionBoundary>
      </div>
    </div>
  );
}
