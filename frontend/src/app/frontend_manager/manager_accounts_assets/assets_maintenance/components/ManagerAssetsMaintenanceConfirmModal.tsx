'use client';
// RESPONSIBILITY: Accessible confirmation dialog for maintenance work order status transitions.
import '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceStyles.css';
import { useManagerAssetsMaintenanceDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceDialogA11y';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertCircle, CheckCircle2, Loader2, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerAssetsMaintenanceConfirmModalProps {
  isOpen: boolean;
  logItem: MaintenanceLogItem | null;
  nextStatus: string | null;
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ManagerAssetsMaintenanceConfirmModal({
  isOpen, logItem, nextStatus, isSubmitting = false, onConfirm, onCancel,
}: ManagerAssetsMaintenanceConfirmModalProps) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const active = isOpen && Boolean(logItem) && Boolean(nextStatus);
  useModalScrollLock(active);
  const dialogRef = useManagerAssetsMaintenanceDialogA11y(active, onCancel, isSubmitting);

  if (!active || !logItem || !nextStatus) return null;
  const isCompleting = nextStatus === 'completed';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="maintenance-confirm-title"
      aria-describedby="maintenance-confirm-desc"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80"
      onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) onCancel(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 focus:outline-none">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onCancel}
          className="absolute right-3 top-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          aria-label={tUi('close_dialog')}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pr-10">
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${isCompleting ? 'bg-success-bg text-success-text border-success' : 'bg-info-bg text-info-text border-info'}`}>
            {isCompleting ? <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /> : <Wrench size={18} strokeWidth={2} aria-hidden="true" />}
          </div>
          <div>
            <h2 id="maintenance-confirm-title" className="text-base font-bold text-text-primary">
              {isCompleting ? tUi('confirm_complete_title') : tUi('confirm_start_title')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {tUi('asset')}: <span className="font-semibold text-text-primary">{logItem.assetName}</span>
            </p>
          </div>
        </div>

        <div id="maintenance-confirm-desc" className="mt-3 text-xs text-text-secondary space-y-2.5 leading-relaxed">
          <p>{tUi('confirm_transition_body', { from: logItem.status.toUpperCase(), to: nextStatus.toUpperCase() })}</p>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <p><span className="text-text-secondary font-medium">{tUi('issue')}:</span> <span className="text-text-primary font-semibold">{displayValue(logItem.issue)}</span></p>
            <p><span className="text-text-secondary font-medium">{tUi('vendor')}:</span> <span className="text-text-primary font-semibold">{displayValue(logItem.vendor)}</span></p>
          </div>
          <p className="text-warning-text flex items-center gap-1.5 font-medium">
            <AlertCircle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            <span>{tUi('confirm_transition_notice')}</span>
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button type="button" disabled={isSubmitting} onClick={onCancel} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            {tUi('cancel')}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold hover:opacity-95 cursor-pointer border disabled:opacity-60 ${isCompleting ? 'mm-pill-routine-active' : 'mm-pill-preventive-active'}`}
          >
            {isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : isCompleting ? <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /> : <Wrench size={18} strokeWidth={2} aria-hidden="true" />}
            <span>{tUi('confirm_advance_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAssetsMaintenanceConfirmModal;
