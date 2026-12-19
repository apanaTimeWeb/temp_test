'use client';
// RESPONSIBILITY: Confirmation alertdialog before executing asset registration mutation.

import '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_styles/ManagerAssetsRegisterStyles.css';
import { useManagerAssetsRegisterDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterDialogA11y';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { CheckCircle2, Loader2, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

export interface ManagerAssetsRegisterConfirmModalProps {
  isOpen: boolean;
  assetData: ManagerAssetsRegisterAsset | null;
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ManagerAssetsRegisterConfirmModal({
  isOpen,
  assetData,
  isPending = false,
  onConfirm,
  onCancel,
}: ManagerAssetsRegisterConfirmModalProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useModalScrollLock(isOpen && Boolean(assetData));
  useManagerAssetsRegisterDialogA11y(isOpen && Boolean(assetData), dialogRef, onCancel, confirmBtnRef);

  if (!isOpen || !assetData) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="asset-register-confirm-title"
      aria-describedby="asset-register-confirm-desc"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4"
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="absolute right-3 top-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          aria-label={tUi('close_dialog')}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pr-10">
          <div className="w-11 h-11 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0">
            <ShieldCheck size={20} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 id="asset-register-confirm-title" className="text-base font-bold text-text-primary">
              {tUi('confirm_modal_title')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {tUi('field_category')}:{' '}
              <span className="font-semibold text-text-primary">{assetData.category}</span>
            </p>
          </div>
        </div>

        <div
          id="asset-register-confirm-desc"
          className="mt-3 text-xs text-text-secondary space-y-2.5 leading-relaxed"
        >
          <p>{tUi('confirm_modal_prompt', { name: assetData.name })}</p>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border text-xs space-y-1">
            <p>
              <span className="text-text-secondary font-medium">{tUi('col_location')}:</span>{' '}
              <span className="text-text-primary font-semibold">{assetData.location}</span>
            </p>
            <p>
              <span className="text-text-secondary font-medium">{tUi('field_initial_condition')}:</span>{' '}
              <span className="text-text-primary font-semibold uppercase">{assetData.status}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="min-h-11 px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {tUi('cancel')}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="mar-pill-active-state inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold hover:opacity-95 motion-safe:transition-all cursor-pointer border disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {isPending ? (
              <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{isPending ? tUi('registering') : tUi('confirm_and_register')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAssetsRegisterConfirmModal;
