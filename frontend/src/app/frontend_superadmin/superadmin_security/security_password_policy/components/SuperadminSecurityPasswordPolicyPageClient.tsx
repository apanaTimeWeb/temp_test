'use client';
import { toast } from 'sonner';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
/** Responsibility: renders the superadmin_security overview route UI; the module Main remains a thin composition boundary. */
/** Data-Flow: canonical route -> SuperadminSecurityPasswordPolicyPageClient -> feature-local sample fixtures and local UI state -> preview rendering; no persistence is claimed. */
import { useState, useEffect } from 'react';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchPasswordPolicy,
  updatePasswordPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_password_policy/api/superadmin_security_password_policy.api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  SUPERADMIN_SECURITY_LOGIN_SCHEMA,
  SUPERADMIN_SECURITY_PASSWORD_SCHEMA,
} from '@/app/frontend_superadmin/superadmin_security/security_password_policy/schemas/SuperadminSecurityPasswordPolicyPolicySchema';
import type { SuperadminSecurityLoginRules, SuperadminSecurityPasswordPolicy } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/types/SuperadminSecurityPasswordPolicyTypes';
import { SUPERADMIN_SECURITY_LOGIN_PREVIEW_DEFAULTS, SUPERADMIN_SECURITY_MFA_PREVIEW, SUPERADMIN_SECURITY_PASSWORD_PREVIEW_DEFAULTS } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/mocks/fixtures/SuperadminSecurityPasswordPolicyPreviewMockFixtures';
import SuperadminSecurityPasswordPolicyPolicyPanels from '@/app/frontend_superadmin/superadmin_security/security_password_policy/components/SuperadminSecurityPasswordPolicyPolicyPanels';

import { ShieldAlert, AlertCircle, KeyRound, CheckCircle2, ShieldCheck, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSuperadminSecurityPasswordPolicyUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/hooks/useSuperadminSecurityPasswordPolicyUnsavedChangesGuard';

/**
 * Renders the `superadmin_security` view owned by `SuperadminSecurityPasswordPolicyPageClient`.
 * Owns local UI state for password policy rules and preview feedback.
 */
export default function SuperadminSecurityPasswordPolicyPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [activeTab] = useState("Password Policy");
  const showToast = (msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_security:SuperadminSecurityPasswordPolicyPageClient:feedback' });
  };

  const loginForm = useForm<SuperadminSecurityLoginRules>({
    resolver: zodResolver(SUPERADMIN_SECURITY_LOGIN_SCHEMA),
    defaultValues: SUPERADMIN_SECURITY_LOGIN_PREVIEW_DEFAULTS,
    mode: 'onChange',
  });
  const passwordForm = useForm<SuperadminSecurityPasswordPolicy>({
    resolver: zodResolver(SUPERADMIN_SECURITY_PASSWORD_SCHEMA),
    defaultValues: SUPERADMIN_SECURITY_PASSWORD_PREVIEW_DEFAULTS,
    mode: 'onChange',
  });

  useEffect(() => {
    let active = true;
    void fetchPasswordPolicy().then((res) => {
      if (!res.success && !isFrontendDemoModeEnabled()) {
        throw new Error(res.message || 'Failed to load password policy');
      }
      const payloadObj = extractSuperadminObject(res);
      if (active && payloadObj) {
        passwordForm.reset({
          ...SUPERADMIN_SECURITY_PASSWORD_PREVIEW_DEFAULTS,
          ...(payloadObj as Partial<SuperadminSecurityPasswordPolicy>),
        });
      }
    }).catch((err) => {
      if (!isFrontendDemoModeEnabled()) {
        toast.error(err instanceof Error ? err.message : 'Failed to load password policy', {
          id: 'superadmin:security_password_policy:load-error',
        });
      }
    });
    return () => { active = false; };
  }, [passwordForm]);
  useSuperadminSecurityPasswordPolicyUnsavedChangesGuard(loginForm.formState.isDirty || passwordForm.formState.isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));
  const [twoFA] = useState(SUPERADMIN_SECURITY_MFA_PREVIEW);

  const handleSave = () => {
    const reportPreviewOnly = () => showToast(tCopy("COPY.VALIDATION_PASSED_FOR_THIS_LOCAL_PREVIEW_NO_SECURITY_POLICY_WAS_CHANGE_EC57E344"));
    if (activeTab === 'Login Security') {
      void loginForm.handleSubmit(reportPreviewOnly)();
      return;
    }
    if (activeTab === 'Password Policy') {
      void passwordForm.handleSubmit((data) => {
        void updatePasswordPolicy({ upper: Boolean(data.upper), symbol: Boolean(data.symbol), length: Number(data.length), expiry: Number(data.expiry) })
          .then((res) => {
            if (!res.success) {
              throw new Error(res.message || 'Failed to update password policy');
            }
            toast.success('Password policy updated.', {
              id: 'superadmin:security_password_policy:update-success',
            });
          })
          .catch((err) => {
            toast.error(err instanceof Error ? err.message : 'Operation failed', {
              id: 'superadmin:security_password_policy:update-error',
            });
          });
      })();
      return;
    }
    showToast('Validation passed for this local preview. No security policy was changed.');
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {/* Notice Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-200 backdrop-blur-md" role="status">
        <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-relaxed">
          {tCopy("COPY.SECURITY_POLICIES_SESSIONS_API_KEY_PREFIXES_FIREWALL_RULES_AND_THREAT_ROWS_ARE_SAMPLE_PREVIEW_DATA_THIS_SCREEN_DOES_NOT_ENFORCE_POLICIES_OR_TERMINATE_SESSIONS_WITHOUT_VERIFIED_HOST_SECURITY_API_CONTRACTS")}
        </p>
      </div>

      {/* Hero Header */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-50/80 dark:from-indigo-950/80 via-white dark:via-[#0a0d22] to-slate-50 dark:to-[#060810] p-5 sm:p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400 shadow-inner">
                <KeyRound size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                Password & Credential Policy
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 motion-safe:animate-pulse" />
                Policy Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Cryptographic entropy thresholds, historical password reuse prevention, and automated credential expiration compliance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300">
              <AlertCircle size={15} className="text-rose-600 dark:text-rose-400" aria-hidden="true" />
              <span>{tCopy("COPY.CRITICAL_ZONE_SUPERADMIN_ONLY")}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Min 12 Characters</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-purple-500/20 bg-gradient-to-b from-white dark:from-[#1b0d2d]/80 to-slate-50 dark:to-[#0a0d24]/95 p-5 shadow-xl backdrop-blur-md hover:border-purple-500/40 motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Min Password Length</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-400 shadow-inner">
              <KeyRound size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-purple-600 dark:text-purple-400 tabular-nums">12 Chars</div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">High-entropy requirement</div>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-b from-white dark:from-[#06201a]/80 to-slate-50 dark:to-[#0a0d24]/95 p-5 shadow-xl backdrop-blur-md hover:border-emerald-500/40 motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Complexity Rules</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400 shadow-inner">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">3 Factors</div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">Uppercase, digit, symbol required</div>
        </div>

        <div className="rounded-2xl border border-sky-500/20 bg-gradient-to-b from-white dark:from-[#081c2d]/80 to-slate-50 dark:to-[#0a0d24]/95 p-5 shadow-xl backdrop-blur-md hover:border-sky-500/40 motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Password Expiry</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-400 shadow-inner">
              <Clock size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">90 Days</div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">Automated rotation prompt</div>
        </div>

        <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-white dark:from-[#0e1338]/90 to-slate-50 dark:to-[#0a0d24]/95 p-5 shadow-xl backdrop-blur-md hover:border-indigo-500/40 motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Breach Detection</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400 shadow-inner">
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">NIST SP</div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">800-63B dictionary filter</div>
        </div>
      </div>

      {/* Content */}
      <div
        className="rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-white dark:from-[#0c0f2b] via-white dark:via-[#090b20] to-slate-50 dark:to-[#060818] shadow-2xl overflow-hidden backdrop-blur-xl min-h-[420px] flex flex-col"
        aria-label="Password Policy Settings"
        tabIndex={0}
      >
        <SuperadminSecurityPasswordPolicyPolicyPanels
          activeTab={activeTab}
          loginRegister={loginForm.register}
          loginErrors={loginForm.formState.errors}
          passwordRegister={passwordForm.register}
          passwordErrors={passwordForm.formState.errors}
          twoFA={twoFA}
          handleSave={handleSave}
        />
      </div>
    </div>
  );
}
