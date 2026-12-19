'use client';

import { ManagerSettingsSecurityTwoFactorSetup } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTwoFactorSetup';
import type { ManagerTwoFactorConfig } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import {
  generateSecurityQrMatrix,
  generateSecurityQrSvgPath,
} from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityQr';
import {
  AlertTriangle,
  Check,
  Copy,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

interface ManagerSettingsSecurityTwoFactorPanelProps {
  twoFactor: ManagerTwoFactorConfig;
  onUpdateTwoFactor: (updated: ManagerTwoFactorConfig) => Promise<boolean> | void;
}

export function ManagerSettingsSecurityTwoFactorPanel({
  twoFactor,
  onUpdateTwoFactor,
}: ManagerSettingsSecurityTwoFactorPanelProps) {
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationError, setVerificationError] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const secretTimerRef = useRef<number | null>(null);
  const codesTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (secretTimerRef.current !== null) window.clearTimeout(secretTimerRef.current);
    if (codesTimerRef.current !== null) window.clearTimeout(codesTimerRef.current);
  }, []);

  const qrSvg = useMemo(() => {
    try {
      const matrix = generateSecurityQrMatrix(twoFactor.qrPayload, 'M');
      return generateSecurityQrSvgPath(matrix, 2);
    } catch {
      return null;
    }
  }, [twoFactor.qrPayload]);

  const handleCopySecret = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(twoFactor.secretKey);
    }
    setCopiedSecret(true);
    toast.success('2FA Secret Key copied!', { id: 'manager-security-copy-secret' });
    if (secretTimerRef.current !== null) window.clearTimeout(secretTimerRef.current);
    secretTimerRef.current = window.setTimeout(() => { setCopiedSecret(false); secretTimerRef.current = null; }, 2000);
  };

  const handleCopyBackupCodes = () => {
    const text = backupCodes.join('\n');
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedCodes(true);
    toast.success('Backup codes copied!', { id: 'manager-security-copy-backup-codes' });
    if (codesTimerRef.current !== null) window.clearTimeout(codesTimerRef.current);
    codesTimerRef.current = window.setTimeout(() => { setCopiedCodes(false); codesTimerRef.current = null; }, 2000);
  };

  const generateBackupCodeBatch = (): string[] => {
    const entropy = new Uint32Array(16);
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(entropy);
    }
    return Array.from({ length: 8 }, (_, idx) => {
      const part1 = 1000 + ((entropy[idx * 2] ?? (idx + 1) * 1337) % 9000);
      const part2 = 1000 + ((entropy[idx * 2 + 1] ?? (idx + 1) * 7331) % 9000);
      return `${part1}-${part2}`;
    });
  };

  const handleRegenerateCodes = () => {
    const newCodes = generateBackupCodeBatch();
    setBackupCodes(newCodes);
    toast.success('8 fresh backup codes generated!', { id: 'manager-security-regen-backup-codes' });
  };

  const handleVerifyAndEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationError('');

    const cleanCode = verificationCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      setVerificationError('Enter a valid 6-digit code.');
      return;
    }

    const activeCodes = backupCodes.length > 0 ? backupCodes : generateBackupCodeBatch();
    if (backupCodes.length === 0) {
      setBackupCodes(activeCodes);
    }

    const ok = await onUpdateTwoFactor({
      ...twoFactor,
      enabled: true,
      lastVerified: new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      backupCodesRemaining: activeCodes.length,
    });

    if (ok === false) return;

    setIsSettingUp(false);
    setVerificationCode('');
    toast.success('Two-Factor Authentication enabled!', { id: 'manager-security-2fa-enabled' });
  };

  const handleConfirmDisable = async () => {
    const ok = await onUpdateTwoFactor({
      ...twoFactor,
      enabled: false,
      lastVerified: undefined,
    });
    if (ok === false) return;
    setShowDisableModal(false);
    toast.success('Two-Factor Authentication disabled.', { id: 'manager-security-2fa-disabled' });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              twoFactor.enabled ? 'bg-success-bg text-success border border-success' : 'bg-warning-bg text-warning border border-warning'
            }`}
          >
            {twoFactor.enabled ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              {twoFactor.enabled ? 'Two-Factor Authentication is ON' : 'Two-Factor Authentication is OFF'}
            </h3>
            <p className="text-xs text-text-secondary">
              {twoFactor.enabled ? 'Protected via Google / Microsoft Authenticator app.' : 'Add a 6-digit TOTP code layer for login protection.'}
            </p>
          </div>
        </div>

        <div className="shrink-0 self-start sm:self-auto">
          {twoFactor.enabled ? (
            <button
              type="button" onClick={() => setShowDisableModal(true)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-danger bg-danger-bg text-danger hover:opacity-90 motion-safe:transition-all cursor-pointer"
            >
              Disable 2FA
            </button>
          ) : !isSettingUp ? (
            <button
              type="button" onClick={() => setIsSettingUp(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-xl bg-primary hover:opacity-90 border border-primary text-on-primary motion-safe:transition-all cursor-pointer shadow-md"
            >
              <Smartphone size={13} />
              <span>Enable 2FA Now</span>
            </button>
          ) : (
            <button
              type="button" onClick={() => setIsSettingUp(false)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border text-text-secondary hover:text-text-primary motion-safe:transition-all cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {!twoFactor.enabled && isSettingUp && (
        <ManagerSettingsSecurityTwoFactorSetup
          qrSvg={qrSvg} secretKey={twoFactor.secretKey} copiedSecret={copiedSecret}
          onCopySecret={handleCopySecret} verificationCode={verificationCode}
          onVerificationCodeChange={(val) => { setVerificationCode(val); setVerificationError(''); }}
          verificationError={verificationError} onSubmitVerify={handleVerifyAndEnable}
        />
      )}

      {twoFactor.enabled && (
        <div className="mgr-sec-panel-surface rounded-xl border p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div className="flex items-center gap-2">
              <Lock size={15} className="text-success" />
              <h4 className="text-xs sm:text-sm font-bold text-text-primary">
                Emergency Backup Codes ({backupCodes.length})
              </h4>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button" onClick={handleCopyBackupCodes}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border border-border bg-surface-highlight hover:bg-surface-hover text-text-primary motion-safe:transition-colors cursor-pointer"
              >
                {copiedCodes ? <Check size={11} className="text-success" /> : <Copy size={11} />}
                <span>Copy All</span>
              </button>
              <button
                type="button" onClick={handleRegenerateCodes}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border border-border bg-surface-highlight hover:bg-surface-hover text-text-primary motion-safe:transition-colors cursor-pointer"
              >
                <RefreshCw size={11} />
                <span>Regenerate</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {backupCodes.map((code, index) => (
              <div
                key={`backup-code-${code}`}
                className="flex items-center justify-between rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs font-semibold text-text-primary"
              >
                <span>{code}</span>
                <span className="text-xs text-text-secondary">#{index + 1}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showDisableModal && (
        <div role="dialog" aria-modal="true" aria-label="Disable Two-Factor Authentication" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4">
          <div className="mgr-sec-modal-surface w-full max-w-sm rounded-xl border p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-danger">
              <AlertTriangle size={20} />
              <h4 className="text-sm font-bold text-text-primary">Disable Two-Factor Authentication?</h4>
            </div>
            <p className="text-xs text-text-secondary">
              Your account will only require a password to sign in. Are you sure?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button" onClick={() => setShowDisableModal(false)}
                className="px-3 py-1.5 rounded-lg border border-border text-xs text-text-primary hover:bg-surface-hover"
              >
                Cancel
              </button>
              <button
                type="button" onClick={handleConfirmDisable}
                className="px-3 py-1.5 rounded-lg bg-danger hover:opacity-90 text-xs font-bold text-on-danger"
              >
                Yes, Disable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
