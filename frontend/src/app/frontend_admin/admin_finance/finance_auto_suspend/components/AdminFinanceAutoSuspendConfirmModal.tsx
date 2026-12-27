'use client';
// RESPONSIBILITY: Accessible confirmation dialog for destructive Run Auto-Suspend and Restore actions.

import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';

interface AdminFinanceAutoSuspendConfirmModalProps {
  isOpen: boolean;
  variant: 'run' | 'restore';
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AdminFinanceAutoSuspendConfirmModal({
  isOpen,
  variant,
  title,
  description,
  confirmLabel,
  cancelLabel,
  isBusy,
  onCancel,
  onConfirm,
}: AdminFinanceAutoSuspendConfirmModalProps) {
  const isRun = variant === 'run';
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isBusy) onCancel();
      }}
    >
      <DialogContent
        className="max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog"
        data-testid={`admin_finance_auto_suspend-confirm-${variant}`}
      >
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                isRun
                  ? 'border-danger bg-danger-bg text-danger-text'
                  : 'border-warning bg-warning-bg text-warning-text'
              }`}
            >
              {isRun ? (
                <AlertTriangle size={18} aria-hidden="true" />
              ) : (
                <RotateCcw size={18} aria-hidden="true" />
              )}
            </span>
            <DialogTitle className="text-base font-bold text-text-primary">{title}</DialogTitle>
          </div>
          <DialogDescription className="text-xs leading-relaxed text-text-secondary">
            {description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            data-testid="admin_finance_auto_suspend-confirm-cancel"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            data-testid="admin_finance_auto_suspend-confirm-submit"
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer ${
              isRun
                ? 'bg-danger text-on-danger'
                : 'bg-primary text-on-primary hover:bg-primary-hover'
            }`}
          >
            {isBusy ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
            <span>{confirmLabel}</span>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
