'use client';
// RESPONSIBILITY: Renders accessible double-verification confirmation dialog before submitting a shift settlement.

import '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_styles/ManagerAccountsDailySettlementStyles.css';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

export interface ManagerAccountsDailySettlementConfirmModalProps {
  isOpen: boolean;
  shiftName: string | null;
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ManagerAccountsDailySettlementConfirmModal({
  isOpen,
  shiftName,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: ManagerAccountsDailySettlementConfirmModalProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useModalScrollLock(isOpen && Boolean(shiftName));

  useEffect(() => {
    if (!isOpen || !shiftName) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    confirmBtnRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, shiftName, isSubmitting, onCancel]);

  if (!isOpen || !shiftName) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="settlement-confirm-title"
      aria-describedby="settlement-confirm-desc"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-fast"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4"
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="absolute end-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-50"
          aria-label={tUi('close_dialog')}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pe-10">
          <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 id="settlement-confirm-title" className="text-base font-bold text-text-primary">
              {tUi('confirm_modal_title')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {tUi('confirm_modal_shift_label')}{' '}
              <span className="font-semibold text-text-primary">{shiftName}</span>
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-warning-bg border border-warning text-xs text-warning-text leading-relaxed">
          <p id="settlement-confirm-desc">
            {tUi('confirm_modal_body', { shift: shiftName })}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 flex-wrap">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="min-h-11 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card disabled:opacity-50"
          >
            {tUi('cancel')}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="mds-btn-glow-emerald inline-flex min-h-11 min-w-40 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-success hover:opacity-90 text-on-success text-xs font-semibold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{tUi('confirm_modal_submit')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsDailySettlementConfirmModal;
