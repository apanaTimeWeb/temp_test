'use client';

import { useEffect, useRef, useState } from 'react';
import { Lock, AlertTriangle, Check, Copy, Download } from 'lucide-react';
import { toast } from 'sonner';

interface SuperadminSecurityMfaRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  recoveryCodes?: string[];
}

export default function SuperadminSecurityMfaRecoveryModal({
  isOpen,
  onClose,
  recoveryCodes = [],
}: SuperadminSecurityMfaRecoveryModalProps) {
  const [copiedCodes, setCopiedCodes] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (prev?.isConnected) prev.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyCodes = () => {
    if (!recoveryCodes.length) return;
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    setCopiedCodes(true);
    toast.success('10 Recovery codes copied to clipboard', { id: 'mfa-copy-codes' });
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedCodes(false);
    }, 2500);
  };

  const handleDownloadCodes = () => {
    if (!recoveryCodes.length) return;
    const content = `SUPERADMIN EMERGENCY RECOVERY CODES\nGenerated: ${new Date().toISOString()}\nAccount: CSO / Emergency Operations\n\n${recoveryCodes.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n\nWARNING: Store these codes in a secure vault. Each code can only be used once.`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `superadmin-recovery-codes-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Emergency recovery codes downloaded securely', { id: 'mfa-download-codes' });
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-codes-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-warning-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 motion-safe:animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-warning-bg border border-warning-border text-warning-text">
              <Lock size={18} aria-hidden="true" />
            </div>
            <div>
              <h3 id="recovery-codes-title" className="text-base font-bold text-text-primary">
                Emergency Backup Recovery Codes
              </h3>
              <p className="text-xs text-text-secondary">Single-use cryptographically sealed tokens</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary text-base font-bold p-1 rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close recovery codes modal"
          >
            ✕
          </button>
        </div>

        <div className="rounded-xl border border-danger-border bg-danger-bg p-3 flex items-start gap-2.5 text-xs text-danger-text">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Treat these recovery codes like physical keys. Store them in an offline password manager or physical vault.
            If you lose access to your primary authenticator, these are the ONLY way to regain access to your SuperAdmin account.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3.5 rounded-xl bg-surface border border-border font-mono text-xs text-success-text">
          {recoveryCodes.map((code, idx) => (
            <div key={code} className="flex items-center justify-between p-1.5 rounded bg-card border border-border">
              <span className="text-text-secondary text-xs">{idx + 1}.</span>
              <span className="font-bold tracking-wider">{code}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCodes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-primary-subtle hover:bg-primary-subtle text-xs font-semibold text-primary-text motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer shadow-xs"
            >
              {copiedCodes ? <Check size={13} className="text-success-text" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              <span>{copiedCodes ? 'Copied!' : 'Copy All'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCodes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer shadow-xs"
            >
              <Download size={13} aria-hidden="true" />
              <span>Download .txt</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-xs font-bold text-on-primary shadow-card motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer"
          >
            I Have Stored Them Safely
          </button>
        </div>
      </div>
    </div>
  );
}