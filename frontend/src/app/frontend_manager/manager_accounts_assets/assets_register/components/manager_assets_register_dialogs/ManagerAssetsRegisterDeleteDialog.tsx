'use client';

import '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_styles/ManagerAssetsRegisterStyles.css';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { Trash2 } from 'lucide-react';

interface ManagerAssetsRegisterDeleteDialogProps {
  pendingDeleteAsset: ManagerAssetsRegisterAsset | null;
  onCancel: () => void;
  onConfirmDelete: (id: number) => void;
}

export function ManagerAssetsRegisterDeleteDialog({
  pendingDeleteAsset,
  onCancel,
  onConfirmDelete,
}: ManagerAssetsRegisterDeleteDialogProps) {
  if (!pendingDeleteAsset) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-asset-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs motion-safe:animate-in fade-in motion-safe:duration-fast"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
            <Trash2 size={20} />
          </div>
          <div>
            <h3 id="delete-asset-title" className="text-sm font-bold text-text-primary">Delete Asset Record</h3>
            <p className="text-xs text-text-secondary mt-0.5 truncate max-w-[200px]">
              #{pendingDeleteAsset.id} — {pendingDeleteAsset.name}
            </p>
          </div>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">
          Are you sure you want to remove this asset from the library register? This record will be permanently deleted.
        </p>
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirmDelete(pendingDeleteAsset.id)}
            className="mar-btn-glow-danger px-4 py-1.5 rounded-xl text-on-primary text-xs font-semibold border hover:opacity-95 motion-safe:transition-all cursor-pointer"
          >
            Delete Asset
          </button>
        </div>
      </div>
    </div>
  );
}
