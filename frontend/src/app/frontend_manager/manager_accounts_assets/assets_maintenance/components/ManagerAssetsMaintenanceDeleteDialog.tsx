'use client';
// RESPONSIBILITY: Accessible delete confirmation dialog for asset maintenance tickets.
import '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceStyles.css';
import { useManagerAssetsMaintenanceDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceDialogA11y';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Loader2, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  pendingDeleteItem: MaintenanceLogItem | null;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirmDelete: (id: number) => void;
}

export function ManagerAssetsMaintenanceDeleteDialog({
  pendingDeleteItem, isDeleting = false, onCancel, onConfirmDelete,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const open = Boolean(pendingDeleteItem);
  useModalScrollLock(open);
  const dialogRef = useManagerAssetsMaintenanceDialogA11y(open, onCancel, isDeleting);

  if (!pendingDeleteItem) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80"
      onClick={(e) => { if (e.target === e.currentTarget && !isDeleting) onCancel(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className="relative w-full max-w-sm rounded-2xl border border-danger bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 focus:outline-none">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="delete-confirm-title" className="text-sm font-bold text-text-primary">{tUi('delete_ticket_title')}</h3>
              <p className="text-xs text-text-secondary mt-0.5 truncate">#{pendingDeleteItem.id} — {pendingDeleteItem.assetName}</p>
            </div>
          </div>
          <button type="button" disabled={isDeleting} onClick={onCancel} aria-label={tUi('close_dialog')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover disabled:opacity-50">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">{tUi('delete_ticket_body')}</p>
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button type="button" disabled={isDeleting} onClick={onCancel} className="inline-flex min-h-11 items-center justify-center px-3.5 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            {tUi('cancel')}
          </button>
          <button type="button" disabled={isDeleting} onClick={() => onConfirmDelete(pendingDeleteItem.id)} className="mm-btn-glow-danger inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border hover:opacity-95 cursor-pointer disabled:opacity-60">
            {isDeleting && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
            <span>{isDeleting ? tUi('deleting') : tUi('delete_ticket_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
