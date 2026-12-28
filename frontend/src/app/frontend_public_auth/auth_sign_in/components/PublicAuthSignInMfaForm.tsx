// RESPONSIBILITY: Accessible TOTP / single-use recovery code MFA challenge step shown after password verification when mfaRequired is true (SEC-01).
// FLOW: PublicAuthSignInPage -> PublicAuthSignInMfaForm -> handleMfaVerify -> usePublicAuthMfaVerifyMutation -> POST /api/auth/mfa/verify
'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface PublicAuthSignInMfaFormProps {
  readonly isBusy: boolean;
  readonly errorMessage: string | null;
  readonly onVerify: (code: string, isRecoveryCode: boolean) => Promise<void>;
  readonly onCancel: () => void;
}

/** Accessible 6-digit TOTP or recovery-code verification step matching the sign-in design system. */
export default function PublicAuthSignInMfaForm({
  isBusy,
  errorMessage,
  onVerify,
  onCancel,
}: PublicAuthSignInMfaFormProps) {
  const t = useTranslations('AUTH');
  const [code, setCode] = useState('');
  const [isRecoveryCode, setIsRecoveryCode] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = code.trim();
    if (!cleaned) return;
    await onVerify(cleaned, isRecoveryCode);
  };

  return (
    <form
      data-testid="auth-mfa-form"
      onSubmit={handleSubmit}
      className="space-y-3"
    >
      <div className="space-y-1 text-center">
        <p className="text-sm font-semibold text-text-primary">{t('LOGIN.mfaTitle')}</p>
        <p className="text-xs text-text-secondary">
          {isRecoveryCode ? t('LOGIN.mfaRecoveryHint') : t('LOGIN.mfaHint')}
        </p>
      </div>

      <div className="space-y-1">
        <label htmlFor="mfa-code" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
          {isRecoveryCode ? t('LOGIN.mfaRecoveryLabel') : t('LOGIN.mfaCodeLabel')}
        </label>
        <input
          id="mfa-code"
          data-testid="auth-mfa-code-input"
          type="text"
          inputMode={isRecoveryCode ? 'text' : 'numeric'}
          autoComplete="one-time-code"
          maxLength={32}
          disabled={isBusy}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={isRecoveryCode ? t('LOGIN.mfaRecoveryPlaceholder') : '123456'}
          className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3.5 py-2.5 text-center text-base font-semibold tracking-widest text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
        />
      </div>

      {errorMessage && (
        <div
          data-testid="auth-mfa-error"
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text"
        >
          <AlertTriangle size={16} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <button
        type="submit"
        data-testid="auth-mfa-submit"
        disabled={isBusy || code.trim().length < 6}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
      >
        <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
        <span>{isBusy ? t('LOGIN.mfaVerifying') : t('LOGIN.mfaSubmit')}</span>
      </button>

      <div className="flex items-center justify-between gap-2 pt-1 text-xs">
        <button
          type="button"
          data-testid="auth-mfa-toggle-recovery"
          disabled={isBusy}
          onClick={() => {
            setIsRecoveryCode((prev) => !prev);
            setCode('');
          }}
          className="min-h-11 cursor-pointer rounded px-1 font-medium text-primary-text hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {isRecoveryCode ? t('LOGIN.mfaUseTotp') : t('LOGIN.mfaUseRecovery')}
        </button>
        <button
          type="button"
          data-testid="auth-mfa-cancel"
          disabled={isBusy}
          onClick={onCancel}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded px-1 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
          <span>{t('COMMON.backToLogin')}</span>
        </button>
      </div>
    </form>
  );
}
