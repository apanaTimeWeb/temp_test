// RESPONSIBILITY: Safe non-blocking modal dialog replacing native browser confirmation dialogs.
import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { ConfirmDialogState } from '@/app/frontend_superadmin/superadmin_features/features_overview/hooks/useSuperadminFeaturesOverviewConfirm';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface ConfirmModalProps {
  dialogState: ConfirmDialogState;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function SuperadminFeaturesOverviewConfirmModal({
  dialogState,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useModalScrollLock(dialogState.isOpen);

  React.useEffect(() => {
    if (!dialogState.isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogState.isOpen, onCancel]);

  if (!dialogState.isOpen) return null;

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="features-confirm-modal-title"
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog p-6 space-y-4 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-150"
      >
        <div className="flex items-start gap-3.5">
          <span
            className={`p-3 rounded-2xl shrink-0 border border-border ${
              dialogState.isDestructive
                ? 'bg-danger-bg text-danger-text'
                : 'bg-warning-bg text-warning-text'
            }`}
          >
            <AlertTriangle size={22} aria-hidden="true" />
          </span>
          <div className="flex-1 min-w-0">
            <h3 id="features-confirm-modal-title" className="text-base font-bold text-text-primary tracking-tight">{dialogState.title}</h3>
            <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
              {dialogState.message}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover p-1.5 rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 w-full sm:w-auto px-4 py-2 rounded-xl border border-border bg-surface text-text-primary text-xs font-semibold hover:bg-surface-hover motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {dialogState.cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-11 w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold motion-safe:transition-all shadow-card cursor-pointer motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              dialogState.isDestructive
                ? 'bg-danger hover:opacity-90 text-on-danger'
                : 'bg-primary hover:bg-primary-hover text-on-primary'
            }`}
          >
            {dialogState.confirmLabel}
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}