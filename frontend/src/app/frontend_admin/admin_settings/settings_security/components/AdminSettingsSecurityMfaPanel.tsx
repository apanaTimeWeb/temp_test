'use client';
// RESPONSIBILITY: Renders self-service TOTP MFA status, setup/verify enrollment, and disable panel for the admin account.
// FLOW: AdminSecurityPage -> useAdminSettingsSecurityMfa -> admin_settings_security_mfa.api.

import {
  sanitizeTotpInput,
  useAdminSettingsSecurityMfa,
} from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityMfa';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { toast } from '@/lib/toast';
import { format } from 'date-fns';
import { AlertTriangle, Copy, Loader2, ShieldCheck, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import type { FormEvent } from 'react';

function formatEnrolledAt(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : format(parsed, 'dd MMM yyyy, hh:mm a');
}

export default function AdminSettingsSecurityMfaPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const searchParams = useSearchParams();
  const forceMfaEnroll = searchParams?.get('forceMfaEnroll') === '1';
  const mfa = useAdminSettingsSecurityMfa();

  const handleCopy = async (value: string, toastId: string) => {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(value);
      toast.success(t('MFA_COPY_SUCCESS'), { id: toastId });
    } catch {
      toast.error(t('MFA_COPY_FAILED'), { id: `${toastId}-error` });
    }
  };

  const onVerifySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mfa.submitVerify();
  };

  const onDisableSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mfa.submitDisable();
  };

  const { status } = mfa;
  const enrolledLabel = status ? formatEnrolledAt(status.enrolledAt) : null;

  return (
    <section className="admin-card p-6" aria-labelledby="admin-security-mfa-title" data-testid="admin_security-mfa-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="admin-security-mfa-title" className="text-base font-semibold text-text-primary">{t('MFA_TITLE')}</h2>
          <p className="mt-1 text-sm text-text-secondary">{t('MFA_DESCRIPTION')}</p>
        </div>
        {status && (
          <span
            data-testid="admin_security-mfa-status-badge"
            className={`admin-badge ${status.keyConfigured && status.enabled ? 'admin-badge-success' : ''}`}
          >
            {!status.keyConfigured
              ? t('MFA_STATUS_UNAVAILABLE')
              : status.enabled
                ? t('MFA_STATUS_ENABLED')
                : t('MFA_STATUS_DISABLED')}
          </span>
        )}
      </div>

      {mfa.isLoading && !status && (
        <div role="status" className="mt-4 flex items-center gap-2 text-sm text-text-secondary">
          <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />
          <span>{t('MFA_STATUS_LOADING')}</span>
        </div>
      )}

      {mfa.isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSecurityErrorMessage(mfa.statusError, mfa.errorMsgs(t('MFA_ERROR_LOAD_STATUS')))}</span>
          <button type="button" onClick={() => void mfa.refetchStatus()} className="inline-flex min-h-11 items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:ring-2">
            {t('RETRY')}
          </button>
        </div>
      )}

      {forceMfaEnroll && status && !status.enabled && (
        <div role="status" data-testid="admin_security-mfa-required-banner" className="mt-4 flex items-start gap-3 rounded-xl border border-warning bg-warning-bg p-4 text-sm text-warning-text">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="font-medium">{t('MFA_ENROLL_REQUIRED_BANNER')}</p>
        </div>
      )}

      {status && !status.keyConfigured && (
        <div role="status" data-testid="admin_security-mfa-key-missing-banner" className="mt-4 flex items-start gap-3 rounded-xl border border-warning bg-warning-bg p-4 text-sm text-warning-text">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t('MFA_KEY_NOT_CONFIGURED_TITLE')}</p>
            <p className="mt-1">{t('MFA_KEY_NOT_CONFIGURED_DESC')}</p>
          </div>
        </div>
      )}

      {status && status.keyConfigured && !status.enabled && !mfa.setupData && (
        <div className="mt-4">
          <button type="button" onClick={mfa.startSetup} disabled={mfa.isSettingUp} data-testid="admin_security-mfa-setup-btn" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:ring-2 disabled:opacity-50">
            {mfa.isSettingUp ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
            <span>{t('MFA_SETUP_BUTTON')}</span>
          </button>
        </div>
      )}

      {status && status.keyConfigured && !status.enabled && mfa.setupData && (
        <div className="mt-4 space-y-4 rounded-xl border border-border bg-surface-highlight p-4" data-testid="admin_security-mfa-setup-section">
          <p className="text-sm text-text-secondary">{t('MFA_SETUP_INSTRUCTIONS')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-xs font-semibold text-text-secondary">{t('MFA_MANUAL_KEY_LABEL')}</p>
              <code data-testid="admin_security-mfa-manual-key" className="mt-1 block break-all font-mono text-sm text-text-primary">{mfa.setupData.manualEntryKey}</code>
              <p className="mt-2 text-xs text-text-secondary">{t('MFA_SECRET_MASKED_LABEL')}: <span className="font-mono">{mfa.setupData.secretMasked}</span></p>
              <button type="button" onClick={() => void handleCopy(mfa.setupData!.manualEntryKey, 'admin-security-mfa-copy-key')} data-testid="admin_security-mfa-copy-key-btn" className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:ring-2">
                <Copy size={14} aria-hidden="true" /><span>{t('MFA_COPY_KEY')}</span>
              </button>
            </div>
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-xs font-semibold text-text-secondary">{t('MFA_OTPAUTH_URI_LABEL')}</p>
              <code data-testid="admin_security-mfa-otpauth-uri" className="mt-1 block break-all font-mono text-xs text-text-primary">{mfa.setupData.otpauthUri}</code>
              <button type="button" onClick={() => void handleCopy(mfa.setupData!.otpauthUri, 'admin-security-mfa-copy-uri')} data-testid="admin_security-mfa-copy-uri-btn" className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:ring-2">
                <Copy size={14} aria-hidden="true" /><span>{t('MFA_COPY_URI')}</span>
              </button>
            </div>
          </div>
          <form onSubmit={onVerifySubmit} className="space-y-3" noValidate>
            <div>
              <label htmlFor="admin-mfa-verify-code" className="block text-xs font-semibold text-text-secondary">{t('MFA_CODE_LABEL')}</label>
              <input id="admin-mfa-verify-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder={t('MFA_CODE_PLACEHOLDER')} value={mfa.verifyCode} onChange={(e) => { mfa.setVerifyCode(sanitizeTotpInput(e.target.value)); if (mfa.verifyError) mfa.setVerifyError(null); }} aria-invalid={Boolean(mfa.verifyError)} aria-describedby={mfa.verifyError ? 'admin-mfa-verify-error' : undefined} data-testid="admin_security-mfa-verify-input" className="admin-input mt-1 min-h-11 w-full max-w-xs rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary focus-visible:ring-2" />
              {mfa.verifyError && <p id="admin-mfa-verify-error" role="alert" className="mt-1 text-xs text-danger-text">{mfa.verifyError}</p>}
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={mfa.isVerifying} data-testid="admin_security-mfa-verify-btn" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:ring-2 disabled:opacity-50">
                {mfa.isVerifying && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>{t('MFA_VERIFY_ENABLE_BUTTON')}</span>
              </button>
              <button type="button" onClick={mfa.clearSetupState} disabled={mfa.isVerifying} data-testid="admin_security-mfa-cancel-btn" className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:ring-2 disabled:opacity-50">
                {t('CANCEL')}
              </button>
            </div>
          </form>
        </div>
      )}

      {status && status.enabled && (
        <div className="mt-4 space-y-3 rounded-xl border border-border bg-card p-4" data-testid="admin_security-mfa-disable-section">
          {enrolledLabel && <p className="text-xs text-text-secondary">{t('MFA_ENROLLED_AT', { date: enrolledLabel })}</p>}
          <div>
            <h3 className="text-sm font-semibold text-text-primary">{t('MFA_DISABLE_TITLE')}</h3>
            <p className="mt-1 text-sm text-text-secondary">{t('MFA_DISABLE_DESCRIPTION')}</p>
          </div>
          <form onSubmit={onDisableSubmit} className="space-y-3" noValidate>
            <div>
              <label htmlFor="admin-mfa-disable-code" className="block text-xs font-semibold text-text-secondary">{t('MFA_CODE_LABEL')}</label>
              <input id="admin-mfa-disable-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder={t('MFA_CODE_PLACEHOLDER')} value={mfa.disableCode} onChange={(e) => { mfa.setDisableCode(sanitizeTotpInput(e.target.value)); if (mfa.disableError) mfa.setDisableError(null); }} aria-invalid={Boolean(mfa.disableError)} aria-describedby={mfa.disableError ? 'admin-mfa-disable-error' : undefined} data-testid="admin_security-mfa-disable-input" className="admin-input mt-1 min-h-11 w-full max-w-xs rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary focus-visible:ring-2" />
              {mfa.disableError && <p id="admin-mfa-disable-error" role="alert" className="mt-1 text-xs text-danger-text">{mfa.disableError}</p>}
            </div>
            <button type="submit" disabled={mfa.isDisabling} data-testid="admin_security-mfa-disable-btn" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-danger bg-danger-bg px-4 py-2 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:ring-2 disabled:opacity-50">
              {mfa.isDisabling ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <ShieldOff size={14} aria-hidden="true" />}
              <span>{t('MFA_DISABLE_BUTTON')}</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
