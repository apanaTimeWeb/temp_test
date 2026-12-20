'use client';

/** Responsibility: renders the superadmin_security Password Policy route UI; delegates data & mutations to useSuperadminSecurityPasswordPolicy. */
import { useState } from 'react';
import { AlertCircle, KeyRound, CheckCircle2, ShieldCheck, Clock, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SuperadminSecurityPasswordPolicyListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_password_policy/components/SuperadminSecurityPasswordPolicyListSkeleton';
import SuperadminSecurityPasswordPolicyPolicyPanels from '@/app/frontend_superadmin/superadmin_security/security_password_policy/components/SuperadminSecurityPasswordPolicyPolicyPanels';
import SuperadminSecurityPasswordPolicySectionBoundary from '@/app/frontend_superadmin/superadmin_security/security_password_policy/components/SuperadminSecurityPasswordPolicySectionBoundary';
import { useSuperadminSecurityPasswordPolicy } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/hooks/useSuperadminSecurityPasswordPolicy';

export default function SuperadminSecurityPasswordPolicyPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [activeTab] = useState('Password Policy');
  const {
    loading,
    isRefreshing,
    saving,
    errorMessage,
    passwordForm,
    watchedValues,
    handleSave,
    refetch,
  } = useSuperadminSecurityPasswordPolicy();

  if (loading) {
    return <SuperadminSecurityPasswordPolicyListSkeleton />;
  }

  const complexityFactors =
    (watchedValues.upper ? 1 : 0) +
    (watchedValues.requireLowercase ? 1 : 0) +
    (watchedValues.requireNumbers ? 1 : 0) +
    (watchedValues.symbol ? 1 : 0);

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {errorMessage && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
          role="alert"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 leading-relaxed">{tCopy('COPY.PW_POLICY_LOAD_ERROR')}</p>
        </div>
      )}

      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
                <KeyRound size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                Password &amp; Credential Policy
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                Policy Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              Cryptographic entropy thresholds, historical password reuse prevention, and automated credential expiration compliance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2 text-xs font-bold text-danger-text">
              <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
              <span>{tCopy('COPY.CRITICAL_ZONE_SUPERADMIN_ONLY')}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-success-border bg-success-bg px-3.5 py-2 text-xs font-bold text-success-text">
              <CheckCircle2 size={15} className="shrink-0" aria-hidden="true" />
              <span>Min {watchedValues.length ?? 12} Characters</span>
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
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Min Password Length</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text">
              <KeyRound size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-purple-text tabular-nums">{watchedValues.length ?? 12} Chars</div>
          <div className="text-xs text-text-secondary mt-1">High-entropy requirement</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Complexity Rules</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-success-border bg-success-bg text-success-text">
              <CheckCircle2 size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-success-text tabular-nums">{complexityFactors} / 4 Factors</div>
          <div className="text-xs text-text-secondary mt-1">Active character class rules</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Password Expiry</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
              <Clock size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-info-text tabular-nums">{watchedValues.expiry ?? 90} Days</div>
          <div className="text-xs text-text-secondary mt-1">Automated rotation prompt</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Hashing Engine</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-primary-text tabular-nums">
            {watchedValues.hashingAlgorithm ?? 'Argon2id'}
          </div>
          <div className="text-xs text-text-secondary mt-1">NIST SP 800-63B compliant</div>
        </div>
      </div>

      {/* Content */}
      <div
        className="rounded-2xl border border-border bg-card shadow-card overflow-hidden min-h-[420px] flex flex-col"
        aria-label="Password Policy Settings"
        tabIndex={0}
      >
        <SuperadminSecurityPasswordPolicySectionBoundary title="Password policy panel could not be displayed.">
          <SuperadminSecurityPasswordPolicyPolicyPanels
            activeTab={activeTab}
            passwordRegister={passwordForm.register}
            passwordErrors={passwordForm.formState.errors}
            watchedValues={watchedValues}
            setPolicyValue={passwordForm.setValue}
            saving={saving}
            handleSave={handleSave}
          />
        </SuperadminSecurityPasswordPolicySectionBoundary>
      </div>
    </div>
  );
}
