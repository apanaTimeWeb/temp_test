'use client';
// RESPONSIBILITY: Mobile card-stack view with full action and data parity for finance_payments.

import { AdminFinancePaymentReverseButton } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentReverseButton';
import type { AdminFinancePayment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsComponentTypes';
import {
  formatAdminFinanceApiAmount,
  formatDate,
  resolvePaymentStatusBadgeClass,
  resolvePaymentStatusLabel,
} from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormat';
import { Download, FileText, Mail, MessageSquare, Receipt } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinancePaymentsMobileCardsProps {
  payments: readonly AdminFinancePayment[];
  allPaymentsCount: number;
  page: number;
  pageSize: number;
  timeRangeLabel: string;
  selectedBranchName?: string;
  modeBadgeClass: Record<AdminFinancePayment['mode'], string>;
  renderModeLabel: (mode: AdminFinancePayment['mode']) => string;
  onPageChange: (nextPage: number) => void;
  onViewReceipt: (payment: AdminFinancePayment) => void;
  onViewInvoice: (payment: AdminFinancePayment) => void;
  onDownloadPdf: (payment: AdminFinancePayment) => void;
  onEmailReceipt: (payment: AdminFinancePayment) => void;
  onShareWhatsApp: (payment: AdminFinancePayment) => void;
  onReversed?: () => void;
}

export function AdminFinancePaymentsMobileCards({
  payments,
  allPaymentsCount,
  page,
  pageSize,
  timeRangeLabel,
  selectedBranchName,
  modeBadgeClass,
  renderModeLabel,
  onPageChange,
  onViewReceipt,
  onViewInvoice,
  onDownloadPdf,
  onEmailReceipt,
  onShareWhatsApp,
  onReversed,
}: AdminFinancePaymentsMobileCardsProps) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const pageItems = payments.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="grid gap-3 md:hidden" aria-label={t('PAYMENT_TITLE')}>
      {payments.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-text-secondary">
          {allPaymentsCount > 0
            ? `No payments found for ${timeRangeLabel} in ${selectedBranchName ?? 'the selected view'}.`
            : t('PAYMENT_EMPTY')}
        </div>
      ) : (
        <>
          {pageItems.map((payment) => (
            <article key={`mobile-${payment.id}`} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-text-primary truncate">{payment.studentName}</div>
                  <div className="font-mono text-xs text-text-secondary">
                    {payment.receiptNumber} · {payment.smartId}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={modeBadgeClass[payment.mode]}>{renderModeLabel(payment.mode)}</span>
                  <span
                    className={`inline-flex min-h-6 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold capitalize whitespace-nowrap ${resolvePaymentStatusBadgeClass(payment.status)}`}
                  >
                    {resolvePaymentStatusLabel(payment.status, { valid: t('VALID'), deleted: t('DELETED'), unknown: t('UNKNOWN') })}
                  </span>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-text-secondary">{t('AMOUNT')}</dt>
                  <dd className="font-bold text-text-primary">
                    {formatAdminFinanceApiAmount(payment.amount + (payment.lateFee ?? 0), payment.currencyCode, payment.amountUnit)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-secondary">{t('DATE')}</dt>
                  <dd className="text-text-primary">{formatDate(payment.date)}</dd>
                </div>
                <div>
                  <dt className="text-text-secondary">{t('TXN_ID')}</dt>
                  <dd className="font-mono text-text-secondary truncate">{payment.txnId || '—'}</dd>
                </div>
                <div>
                  <dt className="text-text-secondary">{t('LATE_FEE')}</dt>
                  <dd className={typeof payment.lateFee === 'number' && payment.lateFee > 0 ? 'font-bold text-warning-text' : 'text-text-secondary'}>
                    {typeof payment.lateFee === 'number'
                      ? formatAdminFinanceApiAmount(payment.lateFee, payment.currencyCode, payment.amountUnit)
                      : '—'}
                  </dd>
                </div>
                {payment.remark ? (
                  <div className="col-span-2">
                    <dt className="text-text-secondary">Remark</dt>
                    <dd className="text-text-primary break-words">{payment.remark}</dd>
                  </div>
                ) : null}
              </dl>
              {payment.status === 'valid' ? (
                <div className="grid grid-cols-6 gap-1.5 pt-2 border-t border-border">
                  <button
                    type="button"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border-focus bg-primary-subtle text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    onClick={() => onViewReceipt(payment)}
                    aria-label={t('VIEW_RECEIPT', { number: payment.receiptNumber })}
                    title="View receipt (80mm)"
                  >
                    <Receipt size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    onClick={() => onViewInvoice(payment)}
                    aria-label={t('VIEW_INVOICE', { number: payment.receiptNumber })}
                    title="View Tax Invoice"
                  >
                    <FileText size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    onClick={() => onDownloadPdf(payment)}
                    aria-label={`Download PDF invoice for ${payment.receiptNumber}`}
                    title="Direct PDF Download"
                  >
                    <Download size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    onClick={() => onEmailReceipt(payment)}
                    aria-label={`Email receipt ${payment.receiptNumber} to ${payment.studentName}`}
                    title="Email Receipt to Student"
                  >
                    <Mail size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    onClick={() => onShareWhatsApp(payment)}
                    aria-label={`Share receipt ${payment.receiptNumber} with ${payment.studentName} on WhatsApp`}
                    title="Share receipt via WhatsApp"
                  >
                    <MessageSquare size={15} aria-hidden="true" />
                  </button>
                  <AdminFinancePaymentReverseButton
                    paymentId={String(payment.id)}
                    receiptNumber={payment.receiptNumber}
                    onSuccess={() => onReversed?.()}
                  />
                </div>
              ) : null}
            </article>
          ))}
          {payments.length > pageSize ? (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => onPageChange(Math.max(0, page - 1))}
                className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
              >
                &larr;
              </button>
              <span className="text-xs text-text-secondary">
                {page + 1} / {Math.ceil(payments.length / pageSize)}
              </span>
              <button
                type="button"
                disabled={(page + 1) * pageSize >= payments.length}
                onClick={() => onPageChange(page + 1)}
                className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
              >
                &rarr;
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default AdminFinancePaymentsMobileCards;
