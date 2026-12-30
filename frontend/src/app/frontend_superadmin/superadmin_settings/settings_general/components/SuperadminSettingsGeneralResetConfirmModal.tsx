'use client';
/**
 * Responsibility: Modal dialog confirming destructive reset of all Global Settings to canonical platform defaults.
 * Flow: User clicks Reset -> Modal opens -> Double confirmation -> Calls onConfirm.
 */
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminSettingsGeneralResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}

const RESET_CONFIRMATION_WORD = 'RESET';

export function SuperadminSettingsGeneralResetConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isPending,
}: SuperadminSettingsGeneralResetConfirmModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const confirmInputRef = useRef<HTMLInputElement>(null);
  const [confirmText, setConfirmText] = useState('');
  const isConfirmed = confirmText.trim() === RESET_CONFIRMATION_WORD;

  useEffect(() => {
    if (isOpen) {
      setConfirmText('');
      confirmInputRef.current?.focus();
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <ModalPortal><div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      aria-describedby="reset-modal-desc"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 motion-safe:animate-fade-in"
    >
      <div
        ref={modalRef}
        className="rounded-2xl border border-danger bg-overlay max-w-md w-full p-6 shadow-dialog flex flex-col gap-5 text-text-primary"
      >
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-danger-bg border border-danger text-danger-text">
              <AlertTriangle size={24} aria-hidden="true" />
            </div>
            <div>
              <h2 id="reset-modal-title" className="text-base font-bold text-text-primary">
                Reset Global Settings?
              </h2>
              <span className="text-xs text-danger-text font-medium">
                Action cannot be undone automatically.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
            aria-label="Close dialog"
            disabled={isPending}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p id="reset-modal-desc" className="text-xs text-text-secondary leading-relaxed">
          This will revert all global setting categories (including Platform info, Branch defaults, MFA policy, Upload caps, and Retention periods) back to system factory defaults.
        </p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="reset-confirm-phrase" className="text-xs font-semibold text-text-primary">
            Type <span className="font-mono text-danger-text">{RESET_CONFIRMATION_WORD}</span> to confirm
          </label>
          <input
            ref={confirmInputRef}
            id="reset-confirm-phrase"
            name="resetConfirmPhrase"
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={RESET_CONFIRMATION_WORD}
            disabled={isPending}
            autoComplete="off"
            data-testid="settings-reset-modal-input"
            className="w-full rounded-xl border border-border-input bg-input px-3 py-2 text-body text-text-primary placeholder:text-text-disabled focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isConfirmed) return;
              onConfirm();
            }}
            disabled={isPending || !isConfirmed}
            className="min-h-11 px-4 py-2 rounded-xl border border-danger bg-danger hover:bg-danger text-xs font-bold text-on-danger shadow-sm inline-flex items-center gap-2 motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="settings-reset-modal-confirm-btn"
          >
            <RotateCcw size={14} className={isPending ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            <span>{isPending ? 'Resetting...' : 'Yes, Reset All Settings'}</span>
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
