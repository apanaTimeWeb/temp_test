'use client';

import '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceStyles.css';
import { AlertCircle,CheckCircle2,Wrench,X } from 'lucide-react';
import { useEffect,useRef } from 'react';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTable';

export interface ManagerAssetsMaintenanceConfirmModalProps {
  isOpen: boolean;
  logItem: MaintenanceLogItem | null;
  nextStatus: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ManagerAssetsMaintenanceConfirmModal({
  isOpen,
  logItem,
  nextStatus,
  onConfirm,
  onCancel,
}: ManagerAssetsMaintenanceConfirmModalProps) {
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

  if (!isOpen || !logItem || !nextStatus) return null;

  const isCompleting = nextStatus === 'completed';
  const actionTitle = isCompleting ? 'Complete Maintenance Order' : 'Start Maintenance Work';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="maintenance-confirm-title"
      aria-describedby="maintenance-confirm-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs motion-safe:animate-in fade-in motion-safe:duration-fast"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4">
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
              isCompleting
                ? 'bg-success-bg text-success-text border-success'
                : 'bg-info-bg text-info-text border-info'
            }`}
          >
            {isCompleting ? <CheckCircle2 size={22} /> : <Wrench size={22} />}
          </div>
          <div>
            <h2 id="maintenance-confirm-title" className="text-base font-bold text-text-primary">
              {actionTitle}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Asset: <span className="font-semibold text-text-primary">{logItem.assetName}</span>
            </p>
          </div>
        </div>

        <div id="maintenance-confirm-desc" className="mt-3 text-xs text-text-secondary space-y-2.5 leading-relaxed">
          <p>
            Are you sure you want to transition this work order from{' '}
            <strong className="text-text-primary uppercase">{logItem.status}</strong> to{' '}
            <strong className="text-text-primary uppercase">{nextStatus}</strong>?
          </p>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border text-micro space-y-1">
            <p>
              <span className="text-text-secondary font-medium">Issue:</span>{' '}
              <span className="text-text-primary font-semibold">{logItem.issue}</span>
            </p>
            <p>
              <span className="text-text-secondary font-medium">Vendor:</span>{' '}
              <span className="text-text-primary font-semibold">{logItem.vendor}</span>
            </p>
          </div>
          <p className="text-warning-text flex items-center gap-1.5 text-micro font-medium">
            <AlertCircle size={14} className="shrink-0" /> Status update will be recorded and updated across the maintenance ledger.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold hover:opacity-95 motion-safe:transition-all cursor-pointer border ${
              isCompleting ? 'mm-pill-routine-active text-on-success' : 'mm-pill-preventive-active text-on-info'
            }`}
          >
            {isCompleting ? <CheckCircle2 size={14} /> : <Wrench size={14} />}
            Confirm & Advance
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAssetsMaintenanceConfirmModal;
