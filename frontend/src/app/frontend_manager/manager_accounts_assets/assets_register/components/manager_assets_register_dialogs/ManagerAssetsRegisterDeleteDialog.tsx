'use client';
// RESPONSIBILITY: Destructive delete confirmation dialog with Escape/Tab trap, scroll lock, and pending lock.

import '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_styles/ManagerAssetsRegisterStyles.css';
import { useManagerAssetsRegisterDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterDialogA11y';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Loader2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

interface ManagerAssetsRegisterDeleteDialogProps {
  pendingDeleteAsset: ManagerAssetsRegisterAsset | null;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirmDelete: (id: number) => void;
}

export function ManagerAssetsRegisterDeleteDialog({
  pendingDeleteAsset,
  isDeleting = false,
  onCancel,
  onConfirmDelete,
}: ManagerAssetsRegisterDeleteDialogProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useModalScrollLock(Boolean(pendingDeleteAsset));
  useManagerAssetsRegisterDialogA11y(
    Boolean(pendingDeleteAsset),
    dialogRef,
    onCancel,
    cancelBtnRef,
  );

  if (!pendingDeleteAsset) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-asset-title"
      aria-describedby="delete-asset-desc"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
            <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 id="delete-asset-title" className="text-sm font-bold text-text-primary">
              {tUi('delete_modal_title')}
            </h3>
            <p className="text-xs text-text-secondary mt-0.5 truncate">
              #{pendingDeleteAsset.id} — {pendingDeleteAsset.name}
            </p>
          </div>
        </div>
        <p id="delete-asset-desc" className="text-xs text-text-secondary leading-relaxed">
          {tUi('delete_modal_body')}
        </p>
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="min-h-11 px-3.5 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {tUi('cancel')}
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => onConfirmDelete(pendingDeleteAsset.id)}
            className="mar-btn-glow-danger inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border hover:opacity-95 motion-safe:transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {isDeleting && (
              <Loader2 size={14} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            )}
            <span>{isDeleting ? tUi('deleting') : tUi('delete_asset')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
