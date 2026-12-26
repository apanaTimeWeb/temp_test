'use client';
// RESPONSIBILITY: Confirmation modal for approving pending petty-cash/high-value expense requests.
import type { AdminAccountsExpensesApprovalModalProps } from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import {
  formatAdminAccountingCurrency,
  isSafeExpenseHttpUrl,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { Check,ExternalLink,Loader2,ShieldCheck } from 'lucide-react';
import { useLocale,useTranslations } from 'next-intl';
import { useCallback } from 'react';

export function AdminAccountsExpensesApprovalModal({
  expense,
  open,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: AdminAccountsExpensesApprovalModalProps) {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen) onCancel();
  }, [onCancel]);

  if (!expense) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <div className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-success" />
              <DialogTitle>{t('APPROVE_TITLE')}</DialogTitle>
            </div>
            <DialogDescription>{t('APPROVE_DESCRIPTION')}</DialogDescription>
          </DialogHeader>

          {/* Request Details Box */}
          <div className="rounded-lg border border-border bg-surface-highlight p-3.5 text-xs space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-text-secondary">{t('BRANCH')}:</span>
                <p className="font-semibold text-text-primary">{displayValue(expense.branchName)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('REQUESTED_BY')}:</span>
                <p className="font-semibold text-text-primary">{displayValue(expense.requestedBy ?? expense.paidBy)}</p>
              </div>
            </div>

            {expense.vendorName && (
              <div className="border-t border-border pt-2">
                <span className="text-text-secondary">{t('VENDOR')}:</span>
                <p className="font-semibold text-text-primary">{expense.vendorName}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 border-t border-border pt-2">
              <div>
                <span className="text-text-secondary">{t('CATEGORY')}:</span>
                <p className="text-text-primary font-medium">{expense.category}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('AMOUNT')}:</span>
                <p className="font-mono text-base font-bold text-text-primary">
                  {formatAdminAccountingCurrency(expense.amount, locale, expense.currency ?? 'INR')}
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-2">
              <span className="text-text-secondary">{t('DESCRIPTION')}:</span>
              <p className="text-text-primary">{expense.description}</p>
              {expense.notes && (
                <p className="text-xs text-text-secondary mt-0.5 italic">{expense.notes}</p>
              )}
            </div>

            {isSafeExpenseHttpUrl(expense.receiptUrl) && expense.receiptUrl && (
              <div className="border-t border-border pt-2 flex items-center justify-between">
                <span className="text-text-secondary">{t('ATTACHED_QUOTATION_LABEL')}</span>
                <a
                  href={expense.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 font-medium text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                >
                  <span>{t('VIEW_QUOTATION')}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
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
              type="button"
              disabled={isSubmitting}
              onClick={() => onConfirm(expense.id)}
              className="inline-flex min-h-11 min-w-28 items-center justify-center gap-1.5 rounded-md bg-success px-4 py-2 text-sm font-medium text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
              <span>{t('APPROVE')}</span>
            </button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAccountsExpensesApprovalModal;

