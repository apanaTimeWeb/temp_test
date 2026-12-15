'use client';

import '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_styles/ManagerAccountsDailySettlementStyles.css';
import { AlertTriangle,CheckCircle2,X } from 'lucide-react';
import { useEffect,useRef } from 'react';

export interface ManagerAccountsDailySettlementConfirmModalProps {
  isOpen: boolean;
  shiftName: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ManagerAccountsDailySettlementConfirmModal({
  isOpen,
  shiftName,
  onConfirm,
  onCancel,
}: ManagerAccountsDailySettlementConfirmModalProps) {
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    confirmBtnRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isOpen || !shiftName) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="settlement-confirm-title"
      aria-describedby="settlement-confirm-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs motion-safe:animate-in fade-in motion-safe:duration-fast"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 motion-safe:animate-in zoom-in-95 motion-safe:duration-fast">
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning-border flex items-center justify-center shrink-0">
            <AlertTriangle size={22} />
          </div>
          <div>
            <h2 id="settlement-confirm-title" className="text-base font-bold text-text-primary">
              Confirm Shift Settlement
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Shift: <span className="font-semibold text-text-primary">{shiftName}</span>
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-warning border border-warning text-xs text-text-secondary leading-relaxed">
          <p id="settlement-confirm-desc">
            Are you sure you want to finalize and settle <strong className="text-text-primary font-semibold">{shiftName}</strong>?
            This marks physical cash drawer verification as completed and closes register discrepancies for this shift. This session action cannot be undone.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-xs"
          >
            Cancel
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            className="mds-btn-glow-emerald inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success hover:bg-success text-on-success text-xs font-semibold shadow-sm motion-safe:transition-all cursor-pointer"
          >
            <CheckCircle2 size={14} />
            <span>Confirm Settlement</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsDailySettlementConfirmModal;
