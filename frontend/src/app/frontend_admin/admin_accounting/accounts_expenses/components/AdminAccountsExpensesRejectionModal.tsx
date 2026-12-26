'use client';
// RESPONSIBILITY: RHF + Zod modal for rejecting pending expense requests with localized audit reason.
import type { AdminAccountsExpensesRejectionModalProps } from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

type RejectionReasonValues = { reason: string };

export function AdminAccountsExpensesRejectionModal({
  expense,
  open,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: AdminAccountsExpensesRejectionModalProps) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const rejectionSchema = useMemo(
    () =>
      z.object({
        reason: z.string().trim().min(5, t('REJECTION_REASON_MIN')).max(255, t('REJECTION_REASON_MAX')),
      }),
    [t],
  );
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<RejectionReasonValues>({
    resolver: zodResolver(rejectionSchema),
    defaultValues: { reason: '' },
  });

  const expenseId = expense?.id ?? null;
  useEffect(() => {
    if (open && expenseId !== null) {
      reset({ reason: '' });
    }
  }, [open, expenseId, reset]);

  useEffect(() => {
    if (!open || !isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, open]);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen && !isSubmitting) onCancel();
  }, [isSubmitting, onCancel]);

  if (!expense) return null;

  const submitForm = handleSubmit((values) => {
    onConfirm(expense.id, values.reason.trim());
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={submitForm} className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-danger-text" aria-hidden="true" />
              <DialogTitle>{t('REJECT_TITLE')}</DialogTitle>
            </div>
            <DialogDescription>{t('REJECT_DESCRIPTION')}</DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border bg-surface-highlight p-3 text-xs space-y-1">
            <p className="font-semibold text-text-primary">{expense.description}</p>
            <p className="text-text-secondary">{t('BRANCH')}: {displayValue(expense.branchName)}</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rejection-reason" className="block text-xs font-semibold text-text-primary">
              {t('REJECTION_REASON')}
            </label>
            <textarea
              maxLength={255}
              id="rejection-reason"
              rows={3}
              required
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={errors.reason ? 'rejection-reason-error' : undefined}
              {...register('reason')}
              placeholder={t('REJECTION_REASON_PLACEHOLDER')}
              className={`w-full rounded-md border bg-card px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                errors.reason ? 'border-danger' : 'border-border-input'
              }`}
            />
            {errors.reason?.message && <p id="rejection-reason-error" role="alert" className="text-xs text-danger-text font-medium">{errors.reason.message}</p>}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
            >
              {t('CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 min-w-28 items-center justify-center gap-1.5 rounded-md bg-danger px-4 py-2 text-sm font-medium text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
              <span>{t('REJECT')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAccountsExpensesRejectionModal;

