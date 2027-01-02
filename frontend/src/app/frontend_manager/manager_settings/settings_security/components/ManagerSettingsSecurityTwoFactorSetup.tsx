'use client';

import { Check, Copy, Loader2, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

interface ManagerSettingsSecurityTwoFactorSetupProps {
  qrSvg: { viewBox: string; path: string } | null;
  secretKey: string;
  copiedSecret: boolean;
  isVerifying?: boolean;
  onCopySecret: () => void;
  verificationCode: string;
  onVerificationCodeChange: (val: string) => void;
  verificationError: string;
  onSubmitVerify: (e: React.FormEvent) => void;
}

/** Authenticator app QR enrollment (white quiet-zone for dark mode), secret key copy, and 6-digit TOTP verification. */
export function ManagerSettingsSecurityTwoFactorSetup({
  qrSvg,
  secretKey,
  copiedSecret,
  isVerifying = false,
  onCopySecret,
  verificationCode,
  onVerificationCodeChange,
  verificationError,
  onSubmitVerify,
}: ManagerSettingsSecurityTwoFactorSetupProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');

  return (
    <div data-testid="manager_settings_security-2fa-setup" className="mgr-sec-panel-surface rounded-xl border p-4 sm:p-5 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-40 h-40 bg-card p-2.5 rounded-xl border border-border shadow-md flex items-center justify-center">
            {qrSvg ? (
              <svg
                data-testid="manager_settings_security-2fa-qr"
                viewBox={qrSvg.viewBox}
                className="w-full h-full"
                shapeRendering="crispEdges"
                aria-label={tUi('step_1_title')}
              >
                <rect width="100%" height="100%" className="fill-white" />
                <path d={qrSvg.path} className="fill-black" />
              </svg>
            ) : (
              <div className="flex items-center justify-center w-full h-full" role="status" aria-label={tUi('step_1_title')}>
                <Loader2 size={24} className="text-primary-text motion-safe:animate-spin" aria-hidden="true" />
              </div>
            )}
          </div>
          <p className="text-xs text-text-secondary">{tUi('step_1_desc')}</p>
        </div>

        <div className="space-y-3">
          <div>
            <span className="text-xs font-semibold text-text-secondary block mb-1">{tUi('manual_entry_key')}</span>
            <div className="flex items-center gap-1.5">
              <div className="flex-1 min-h-11 flex items-center rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs font-bold tracking-wider text-text-primary break-all">
                {secretKey || '—'}
              </div>
              <button
                type="button"
                data-testid="manager_settings_security-btn-copy-secret"
                onClick={onCopySecret}
                disabled={!secretKey}
                title={tUi('copy_secret')}
                aria-label={tUi('copy_secret')}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border bg-surface-highlight hover:bg-surface-hover text-text-primary cursor-pointer disabled:opacity-50"
              >
                {copiedSecret ? <Check size={14} className="text-success" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <form onSubmit={onSubmitVerify} className="space-y-3 pt-1">
            <div>
              <label htmlFor="twoFactorCode" className="text-xs font-semibold text-text-primary block mb-1">
                {tUi('step_2_title')}
              </label>
              <input
                id="twoFactorCode"
                name="totpCode"
                data-testid="manager_settings_security-input-totp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={verificationCode}
                onChange={(e) => onVerificationCodeChange(e.target.value)}
                placeholder={tUi('verification_code_placeholder')}
                aria-invalid={Boolean(verificationError)}
                aria-describedby={verificationError ? 'twoFactorCode-error' : undefined}
                className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-center font-mono text-base font-bold tracking-widest text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                required
              />
              {verificationError && (
                <p id="twoFactorCode-error" role="alert" className="text-xs text-danger-text mt-1">{verificationError}</p>
              )}
            </div>

            <button
              type="submit"
              data-testid="manager_settings_security-btn-verify-2fa"
              disabled={isVerifying || verificationCode.trim().length !== 6}
              className="min-h-11 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:opacity-90 border border-primary disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2 text-xs font-bold text-on-primary cursor-pointer shadow-md"
            >
              {isVerifying ? <Loader2 size={14} className="motion-safe:animate-spin" /> : <ShieldCheck size={14} />}
              {tUi('btn_verify_enable')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
