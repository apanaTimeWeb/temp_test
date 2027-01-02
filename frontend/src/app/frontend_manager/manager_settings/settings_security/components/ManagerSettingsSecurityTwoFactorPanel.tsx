'use client';

import { ManagerSettingsSecurityTwoFactorSetup } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTwoFactorSetup';
import type { ManagerTwoFactorConfig } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { generateSecurityQrMatrix, generateSecurityQrSvgPath } from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityQr';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, Check, Copy, KeyRound, Loader2, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

interface ManagerSettingsSecurityTwoFactorPanelProps {
  twoFactor: ManagerTwoFactorConfig;
  backupCodes?: string[];
  onClearBackupCodes?: () => void;
  isSettingUpMfa?: boolean;
  isVerifyingMfa?: boolean;
  isDisablingMfa?: boolean;
  onStartSetup: () => Promise<{ secretKey: string; qrPayload: string } | null>;
  onVerifyAndEnable: (totpCode: string) => Promise<boolean>;
  onDisable: (totpCode?: string) => Promise<boolean>;
}

/** Real 2-step TOTP enrollment/disable panel showing one-time recovery codes returned on verify. */
export function ManagerSettingsSecurityTwoFactorPanel({
  twoFactor,
  backupCodes = [],
  onClearBackupCodes,
  isSettingUpMfa = false,
  isVerifyingMfa = false,
  isDisablingMfa = false,
  onStartSetup,
  onVerifyAndEnable,
  onDisable,
}: ManagerSettingsSecurityTwoFactorPanelProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [verificationError, setVerificationError] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const secretTimerRef = useRef<number | null>(null);
  const codesTimerRef = useRef<number | null>(null);
  useModalScrollLock(showDisableModal);

  useEffect(() => () => {
    if (secretTimerRef.current !== null) window.clearTimeout(secretTimerRef.current);
    if (codesTimerRef.current !== null) window.clearTimeout(codesTimerRef.current);
  }, []);
  useEffect(() => {
    if (!showDisableModal) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !isDisablingMfa) setShowDisableModal(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDisableModal, isDisablingMfa]);

  const qrSvg = useMemo(() => {
    if (!twoFactor.qrPayload) return null;
    try {
      return generateSecurityQrSvgPath(generateSecurityQrMatrix(twoFactor.qrPayload, 'M'), 2);
    } catch { return null; }
  }, [twoFactor.qrPayload]);

  const handleBeginSetup = async () => {
    const started = await onStartSetup();
    if (started) setIsSettingUp(true);
  };

  const handleCopySecret = async () => {
    if (!twoFactor.secretKey) return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tUi('clipboard_failed'), { id: 'manager-security-copy-secret-err' });
      return;
    }
    try {
      await navigator.clipboard.writeText(twoFactor.secretKey);
      setCopiedSecret(true);
      toast.success(tUi('secret_copied'), { id: 'manager-security-copy-secret' });
      if (secretTimerRef.current !== null) window.clearTimeout(secretTimerRef.current);
      secretTimerRef.current = window.setTimeout(() => { setCopiedSecret(false); secretTimerRef.current = null; }, 2000);
    } catch {
      toast.error(tUi('clipboard_failed'), { id: 'manager-security-copy-secret-err' });
    }
  };

  const handleVerifyAndEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationError('');
    const cleanCode = verificationCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) { setVerificationError(tUi('invalid_2fa_code')); return; }
    const ok = await onVerifyAndEnable(cleanCode);
    if (!ok) { setVerificationError(tUi('invalid_2fa_code')); return; }
    setIsSettingUp(false);
    setVerificationCode('');
  };

  const handleCopyBackupCodes = async () => {
    if (backupCodes.length === 0) return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tUi('clipboard_failed'), { id: 'manager-security-copy-codes-err' });
      return;
    }
    try {
      await navigator.clipboard.writeText(backupCodes.join('\n'));
      setCopiedCodes(true);
      toast.success(tUi('codes_copied_toast'), { id: 'manager-security-copy-codes' });
      if (codesTimerRef.current !== null) window.clearTimeout(codesTimerRef.current);
      codesTimerRef.current = window.setTimeout(() => { setCopiedCodes(false); codesTimerRef.current = null; }, 2000);
    } catch {
      toast.error(tUi('clipboard_failed'), { id: 'manager-security-copy-codes-err' });
    }
  };

  const handleConfirmDisable = async () => {
    const clean = disableCode.replace(/\s+/g, '');
    const ok = await onDisable(clean || undefined);
    if (!ok) return;
    setShowDisableModal(false);
    setDisableCode('');
  };

  return (
    <div data-testid="manager_settings_security-2fa-panel" className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${twoFactor.enabled ? 'bg-success-bg text-success-text border border-success' : 'bg-warning-bg text-warning-text border border-warning'}`}>
            {twoFactor.enabled ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              {twoFactor.enabled ? tUi('two_factor_status_enabled') : tUi('two_factor_status_disabled')}
            </h3>
            <p className="text-xs text-text-secondary">
              {twoFactor.enabled ? tUi('two_factor_enabled_desc') : tUi('two_factor_disabled_desc')}
            </p>
          </div>
        </div>

        <div className="shrink-0 self-start sm:self-auto">
          {twoFactor.enabled ? (
            <button type="button" data-testid="manager_settings_security-btn-disable-2fa" onClick={() => setShowDisableModal(true)} className="min-h-11 text-xs font-semibold px-3.5 py-2 rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 cursor-pointer">
              {tUi('btn_disable_2fa')}
            </button>
          ) : !isSettingUp ? (
            <button type="button" data-testid="manager_settings_security-btn-enable-2fa" disabled={isSettingUpMfa} onClick={() => void handleBeginSetup()} className="min-h-11 inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-primary hover:opacity-90 border border-primary text-on-primary cursor-pointer shadow-md disabled:opacity-50">
              {isSettingUpMfa ? <Loader2 size={14} className="motion-safe:animate-spin" /> : <Smartphone size={14} />}
              <span>{tUi('btn_enable_2fa')}</span>
            </button>
          ) : (
            <button type="button" onClick={() => setIsSettingUp(false)} className="min-h-11 text-xs font-medium px-3.5 py-2 rounded-lg border border-border text-text-secondary hover:text-text-primary cursor-pointer">
              {tUi('btn_cancel')}
            </button>
          )}
        </div>
      </div>

      {twoFactor.enabled && backupCodes.length > 0 && (
        <div
          role="region"
          aria-label={tUi('backup_codes_title')}
          data-testid="manager_settings_security-backup-codes-card"
          className="rounded-xl border border-warning bg-warning-bg p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <KeyRound size={18} className="text-warning-text shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="text-sm font-bold text-text-primary">{tUi('backup_codes_title')}</h4>
                <p className="text-xs text-text-secondary mt-0.5">{tUi('backup_codes_desc')}</p>
                <p className="text-xs font-semibold text-warning-text mt-1">{tUi('backup_codes_once_warning')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" data-testid="manager_settings_security-btn-copy-backup-codes" onClick={() => void handleCopyBackupCodes()} className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer">
                {copiedCodes ? <Check size={14} className="text-success-text" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{tUi('btn_copy_all_codes')}</span>
              </button>
              {onClearBackupCodes && (
                <button type="button" data-testid="manager_settings_security-btn-dismiss-backup-codes" onClick={onClearBackupCodes} className="min-h-11 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
                  {tUi('btn_codes_saved_done')}
                </button>
              )}
            </div>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {backupCodes.map((code) => (
              <li key={code} className="rounded-lg border border-border bg-card px-3 py-2 text-center font-mono text-xs font-bold tracking-wider text-text-primary select-all">
                {code}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!twoFactor.enabled && isSettingUp && (
        <ManagerSettingsSecurityTwoFactorSetup
          qrSvg={qrSvg}
          secretKey={twoFactor.secretKey}
          copiedSecret={copiedSecret}
          isVerifying={isVerifyingMfa}
          onCopySecret={() => void handleCopySecret()}
          verificationCode={verificationCode}
          onVerificationCodeChange={(val) => { setVerificationCode(val); setVerificationError(''); }}
          verificationError={verificationError}
          onSubmitVerify={(e) => void handleVerifyAndEnable(e)}
        />
      )}

      {showDisableModal && (
        <div role="dialog" aria-modal="true" aria-label={tUi('confirm_disable_2fa_title')} data-testid="manager_settings_security-disable-2fa-modal" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4" onClick={() => { if (!isDisablingMfa) setShowDisableModal(false); }}>
          <div className="mgr-sec-modal-surface w-full max-w-sm rounded-xl border p-5 space-y-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 text-danger-text">
              <AlertTriangle size={20} />
              <h4 className="text-sm font-bold text-text-primary">{tUi('confirm_disable_2fa_title')}</h4>
            </div>
            <p className="text-xs text-text-secondary">{tUi('confirm_disable_2fa_desc')}</p>
            <div>
              <label htmlFor="disableTwoFactorCode" className="text-xs font-semibold text-text-primary block mb-1">{tUi('step_2_title')}</label>
              <input id="disableTwoFactorCode" name="disableTotpCode" type="text" inputMode="numeric" maxLength={6} value={disableCode} onChange={(e) => setDisableCode(e.target.value)} placeholder={tUi('verification_code_placeholder')} className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-center font-mono text-sm font-bold tracking-widest text-text-primary" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowDisableModal(false)} className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs text-text-primary hover:bg-surface-hover cursor-pointer">{tUi('btn_cancel')}</button>
              <button type="button" data-testid="manager_settings_security-btn-confirm-disable-2fa" disabled={isDisablingMfa} onClick={() => void handleConfirmDisable()} className="min-h-11 px-3 py-1.5 rounded-lg bg-danger hover:opacity-90 disabled:opacity-50 text-xs font-bold text-on-danger cursor-pointer">
                {isDisablingMfa ? tUi('btn_updating') : tUi('btn_confirm_disable')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
