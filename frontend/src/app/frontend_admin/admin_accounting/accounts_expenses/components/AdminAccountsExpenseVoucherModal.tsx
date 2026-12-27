'use client';
// RESPONSIBILITY: Audit voucher detail dialog with safe print, WhatsApp share, and approval triggers.

import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { buildExpenseVoucherPrintHtml } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesVoucherHtml';
import {
  formatAdminAccountingCurrency,
  isSafeExpenseHttpUrl,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import {
  Building2, CheckCircle2, Clock, CreditCard, ExternalLink, FileText,
  Printer, Receipt, Share2, Tag, User, X, XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useState } from 'react';
import { toast } from 'sonner';

interface AdminAccountsExpenseVoucherModalProps {
  expense: AdminAccountingExpense | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove?: (expense: AdminAccountingExpense) => void;
  onReject?: (expense: AdminAccountingExpense) => void;
}

export function AdminAccountsExpenseVoucherModal({
  expense,
  isOpen,
  onClose,
  onApprove,
  onReject,
}: AdminAccountsExpenseVoucherModalProps) {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const waPhoneInputId = useId();
  const [showWhatsappPanel, setShowWhatsappPanel] = useState(false);
  const [vendorPhone, setVendorPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  useEffect(() => {
    setShowWhatsappPanel(false);
    setVendorPhone('');
    setPhoneError(null);
  }, [isOpen, expense?.id]);

  if (!isOpen || !expense) return null;

  const voucherNo = expense.voucherNo ?? `EXP-${String(expense.id).padStart(4, '0')}`;
  const isPending = expense.status === 'PENDING_APPROVAL';
  const isApproved = expense.status === 'APPROVED' || !expense.status;
  const isRejected = expense.status === 'REJECTED';
  const vendor = displayValue(expense.vendorName);
  const claimant = displayValue(expense.requestedBy ?? expense.paidBy);

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printWindow = window.open('', '_blank', 'width=750,height=800');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.opener = null;
    printWindow.document.write(buildExpenseVoucherPrintHtml(expense, voucherNo, vendor, claimant, isApproved, locale));
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const buildWhatsappText = (): string =>
    `*Library Operational Expense Voucher*\nRef: ${voucherNo}\nBranch: ${displayValue(expense.branchName)}\nCategory: ${expense.category}\nVendor: ${vendor}\nItem: ${expense.description}\nAmount: ${formatAdminAccountingCurrency(expense.amount, locale, expense.currency ?? 'INR')}\nClaimed By: ${claimant}\nStatus: ${expense.status ?? 'APPROVED'}\nAuthorized By: ${displayValue(expense.approvedBy)}`;

  const handleSendLoggedWhatsApp = () => {
    const digits = vendorPhone.replace(/\D/g, '').slice(-15);
    if (digits.length < 7 || digits.length > 15) {
      setPhoneError(t('VOUCHER_WA_PHONE_INVALID'));
      return;
    }
    setPhoneError(null);
    const rawText = buildWhatsappText();
    const popup = window.open(`https://wa.me/${digits}?text=${encodeURIComponent(rawText)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordAdminManualWhatsappDispatch({
      recipientPhone: digits,
      messageContent: rawText,
      messageType: 'expense_voucher',
      branchId: expense.branchId ?? undefined,
    });
    toast.success(t('VOUCHER_WA_LOGGED_TOAST'), { id: 'admin-expense-wa-logged' });
    setShowWhatsappPanel(false);
    setVendorPhone('');
  };

  const handleShareGenericWhatsApp = () => {
    const rawText = buildWhatsappText();
    const popup = window.open(`https://wa.me/?text=${encodeURIComponent(rawText)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    toast.info(t('VOUCHER_WA_UNLOGGED_TOAST'), { id: 'admin-expense-wa-unlogged' });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-2xl rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border bg-surface-highlight px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-danger bg-danger-bg text-danger-text">
              <Receipt className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-bold text-text-primary">{t('VOUCHER_MODAL_TITLE')}</DialogTitle>
                <span className="rounded bg-danger-bg border border-danger px-2 py-0.5 text-xs font-mono font-bold text-danger-text">
                  {voucherNo}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">{t('VOUCHER_MODAL_SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('VOUCHER_MODAL_CLOSE_ARIA')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('VOUCHER_TOTAL_AMOUNT')}</span>
              <div className="text-2xl sm:text-3xl font-extrabold text-text-primary font-mono mt-1">
                {formatAdminAccountingCurrency(expense.amount, locale, expense.currency ?? 'INR')}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary">
                  <CreditCard className="h-3 w-3" aria-hidden="true" />
                  {t('VOUCHER_MODE_LABEL')} <strong className="uppercase">{expense.mode}</strong>
                </span>
                {expense.isPettyCashRequest && (
                  <span className="rounded bg-warning-bg border border-warning px-2 py-0.5 text-xs font-semibold text-warning-text">
                    {t('PETTY_CASH_BADGE')}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('VOUCHER_APPROVAL_STATUS')}</span>
              <div className="mt-1">
                {isApproved && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-3 py-1 text-xs font-bold text-success-text">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {t('VOUCHER_APPROVED_DISBURSED')}
                  </span>
                )}
                {isPending && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-warning bg-warning-bg px-3 py-1 text-xs font-bold text-warning-text">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    {t('VOUCHER_PENDING_ADMIN')}
                  </span>
                )}
                {isRejected && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-3 py-1 text-xs font-bold text-danger-text">
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    {t('VOUCHER_REJECTED_ADMIN')}
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary mt-2">
                {t('VOUCHER_RECORD_DATE')} <strong className="text-text-primary">{expense.date}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary">
                <Building2 className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
                {t('VOUCHER_VENDOR_SECTION')}
              </div>
              <div>
                <p className="text-sm font-bold text-text-primary">{vendor}</p>
                <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                  <Tag className="h-3 w-3" aria-hidden="true" />
                  {t('VOUCHER_CATEGORY_LABEL')} <span className="font-medium text-text-primary">{expense.category}</span>
                </p>
                <p className="text-xs text-text-secondary mt-0.5">
                  {t('VOUCHER_BRANCH_LABEL')} <span className="font-semibold text-text-primary">{displayValue(expense.branchName)}</span>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary">
                <User className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
                {t('VOUCHER_STAFF_SECTION')}
              </div>
              <div className="space-y-1 text-xs">
                <div>
                  <span className="text-text-secondary">{t('VOUCHER_CLAIMED_BY')}</span>
                  <p className="font-bold text-text-primary">{claimant}</p>
                </div>
                <div>
                  <span className="text-text-secondary">{t('VOUCHER_AUTHORIZED_BY')}</span>
                  <p className="font-bold text-text-primary">{displayValue(expense.approvedBy, isApproved ? '—' : t('VOUCHER_PENDING_REVIEW'))}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('VOUCHER_PURPOSE_SECTION')}</span>
            <p className="text-sm font-semibold text-text-primary">{expense.description}</p>
            {expense.notes && (
              <div className="rounded-lg bg-surface-highlight p-2.5 text-xs text-text-secondary border border-border">
                <strong className="text-text-primary">{t('VOUCHER_MANAGER_NOTES')} </strong>
                {expense.notes}
              </div>
            )}
            {expense.rejectionReason && (
              <div className="rounded-lg bg-danger-bg p-2.5 text-xs text-danger-text border border-danger">
                <strong>{t('VOUCHER_REJECTION_AUDIT')} </strong>
                {expense.rejectionReason}
              </div>
            )}
            {isSafeExpenseHttpUrl(expense.receiptUrl) && expense.receiptUrl && (
              <div className="pt-2 flex items-center justify-between border-t border-border mt-3 text-xs">
                <span className="text-text-secondary">{t('VOUCHER_ATTACHMENT_LABEL')}</span>
                <a
                  href={expense.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('VOUCHER_VIEW_ATTACHMENT')}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>

        {showWhatsappPanel && (
          <div className="border-t border-border bg-card px-6 py-4 space-y-2.5" data-testid="admin-expense-voucher-wa-panel">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text-primary">{t('VOUCHER_WA_PANEL_TITLE')}</span>
              <button
                type="button"
                onClick={() => { setShowWhatsappPanel(false); setPhoneError(null); }}
                aria-label={t('VOUCHER_CLOSE')}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div>
              <label htmlFor={waPhoneInputId} className="block text-xs font-semibold text-text-secondary mb-1">
                {t('VOUCHER_WA_PHONE_LABEL')}
              </label>
              <input
                id={waPhoneInputId}
                type="tel"
                inputMode="tel"
                maxLength={20}
                value={vendorPhone}
                onChange={(e) => { setVendorPhone(e.target.value); if (phoneError) setPhoneError(null); }}
                placeholder={t('VOUCHER_WA_PHONE_PLACEHOLDER')}
                aria-invalid={Boolean(phoneError)}
                className="w-full min-h-11 rounded-lg border border-border bg-input px-3 text-xs text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <p className="text-xs text-text-secondary mt-1">{t('VOUCHER_WA_PHONE_HINT')}</p>
              {phoneError && (
                <p role="alert" className="text-xs text-danger-text mt-1">{phoneError}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSendLoggedWhatsApp}
                data-testid="admin-expense-voucher-wa-send-logged"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-success px-3 py-2 text-xs font-semibold text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {t('VOUCHER_WA_SEND_LOG')}
              </button>
              <button
                type="button"
                onClick={handleShareGenericWhatsApp}
                data-testid="admin-expense-voucher-wa-share-unlogged"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {t('VOUCHER_WA_SHARE_UNLOGGED')}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-highlight px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              {t('VOUCHER_PRINT')}
            </button>
            <button
              type="button"
              aria-expanded={showWhatsappPanel}
              onClick={() => setShowWhatsappPanel((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              {t('VOUCHER_WHATSAPP')}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isPending && onApprove && (
              <button
                type="button"
                onClick={() => onApprove(expense)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-success px-3 py-2 text-xs font-semibold text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {t('VOUCHER_APPROVE_RELEASE')}
              </button>
            )}
            {isPending && onReject && (
              <button
                type="button"
                onClick={() => { onReject(expense); onClose(); }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                {t('REJECT')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              {t('VOUCHER_CLOSE')}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAccountsExpenseVoucherModal;
