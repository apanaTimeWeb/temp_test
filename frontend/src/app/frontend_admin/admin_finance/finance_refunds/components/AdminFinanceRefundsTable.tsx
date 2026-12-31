'use client';

import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { formatAdminFinanceApiAmount, formatDate } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import { getAdminFinanceRefundStatusLabelKey } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsRefundStatus';
import { buildRefundNotificationMessage } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsScope';
import { buildWhatsAppLink, downloadRefundVoucherPdf } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsPdf';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { ArrowDown, ArrowUp, ArrowUpDown, Building2, Check, CheckCircle2, Eye, FileText, MessageSquare, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

const ADMIN_FINANCE_REFUND_STATUS_BADGE: Record<AdminFinanceRefund['status'], string> = {
  pending: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-warning bg-warning-bg px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-warning-text',
  approved: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-success-text',
  rejected: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-danger bg-danger-bg px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-danger-text',
  processed: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-info bg-info-bg px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-info-text',
};

type RefundSortField = 'studentName' | 'branchName' | 'exitDate' | 'depositHeld' | 'deductionAmount' | 'netRefund' | 'status' | 'paymentMethod';

interface AdminFinanceRefundsTableProps {
  refunds: AdminFinanceRefund[];
  isPending: boolean;
  selectedBranchName?: string;
  onApprove: (refund: AdminFinanceRefund) => void;
  onReject: (refund: AdminFinanceRefund) => void;
  onViewDetail?: (refund: AdminFinanceRefund) => void;
  onDisburse?: (refund: AdminFinanceRefund) => void;
}

function RefundRowActions({
  refund, mobile, onApprove, onReject, onDisburse, onViewDetail, t, tl,
}: {
  refund: AdminFinanceRefund;
  mobile?: boolean;
  onApprove: (r: AdminFinanceRefund) => void;
  onReject: (r: AdminFinanceRefund) => void;
  onDisburse?: (r: AdminFinanceRefund) => void;
  onViewDetail?: (r: AdminFinanceRefund) => void;
  t: (k: string) => string;
  tl: (k: string, f: string, v?: Record<string, string | number>) => string;
}) {
  return (
    <div className={mobile ? 'flex flex-wrap items-center gap-2 pt-2 border-t border-border' : 'flex items-center gap-2'}>
      {refund.status === 'pending' ? (
        <div className={mobile ? 'contents' : 'flex items-center gap-1.5'}>
          <button type="button" data-testid={`admin_finance_refunds-row-${refund.id}-approve`} className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${mobile ? 'flex-1 border border-success bg-success-bg px-3 text-xs text-success-text' : 'px-2.5 py-2 text-xs bg-success text-on-success hover:opacity-90 shadow-card motion-safe:transition-opacity'}`} onClick={() => onApprove(refund)}>
            <Check size={mobile ? 14 : 12} strokeWidth={2.5} aria-hidden="true" /><span>{t('APPROVE')}</span>
          </button>
          <button type="button" data-testid={`admin_finance_refunds-row-${refund.id}-reject`} className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${mobile ? 'flex-1 border border-danger bg-danger-bg px-3 text-xs text-danger-text' : 'border border-danger bg-danger-bg px-2.5 py-2 text-xs text-danger-text hover:opacity-90 motion-safe:transition-opacity'}`} onClick={() => onReject(refund)}>
            <X size={mobile ? 14 : 12} strokeWidth={2.5} aria-hidden="true" /><span>{t('REJECT')}</span>
          </button>
        </div>
      ) : refund.status === 'approved' ? (
        <div className={mobile ? 'contents' : 'flex items-center gap-1.5'}>
          {!mobile && <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-text bg-success-bg border border-success px-2 py-0.5 rounded-full"><CheckCircle2 size={12} aria-hidden="true" /> {t('APPROVED')}</span>}
          <button type="button" data-testid={`admin_finance_refunds-row-${refund.id}-disburse`} className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-info text-xs font-semibold text-on-info cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${mobile ? 'flex-1 px-3' : 'px-2.5 py-2 hover:opacity-90 shadow-card motion-safe:transition-opacity'}`} onClick={() => (onDisburse ? onDisburse(refund) : onViewDetail?.(refund))} title={tl('REF_DISBURSE_TITLE', 'Disburse payment & record transaction UTR')}>
            <RotateCcw size={mobile ? 14 : 11} aria-hidden="true" /><span>{tl('REF_DISBURSE_BTN', 'Disburse')}</span>
          </button>
        </div>
      ) : !mobile && refund.status === 'processed' ? (
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 text-xs text-text-primary font-mono font-bold">UTR: {refund.transactionUtr || '—'}</span>
          <span className="block text-xs text-text-secondary font-mono">{refund.paymentMethod ?? '—'}{refund.receiptNumber ? ` · ${refund.receiptNumber}` : ''}</span>
        </div>
      ) : !mobile ? (
        <span className="text-xs text-text-secondary italic">{refund.rejectionReason ?? t('REFUND_VIEW_ONLY')}</span>
      ) : null}

      <div className={mobile ? 'contents' : 'flex items-center gap-1.5 ms-auto'}>
        <button type="button" data-testid={`admin_finance_refunds-row-${refund.id}-pdf`} className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text hover:opacity-90 motion-safe:transition-opacity shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${mobile ? 'px-3' : ''}`} onClick={() => { downloadRefundVoucherPdf(refund, { feeTitle: tl('REF_PDF_FEE_TITLE', 'SMART LIBRARY - FEE REFUND VOUCHER'), depositTitle: tl('REF_PDF_DEPOSIT_TITLE', 'SMART LIBRARY - SECURITY DEPOSIT REFUND VOUCHER'), divisionLabel: tl('REF_PDF_DIVISION', 'Treasury Clearance Division'), voucherRefId: tl('REF_PDF_VOUCHER_REF', 'Voucher Ref ID'), exitDate: tl('REF_PDF_EXIT_DATE', 'Exit Clearance Date'), currentSession: tl('REF_PDF_CURRENT_SESSION', 'Current Session'), refundStatus: tl('REF_PDF_STATUS', 'Refund Status'), disbursementMethod: tl('REF_PDF_METHOD', 'Disbursement Method'), deductionsAppliedPrefix: tl('REF_PDF_DEDUCTIONS_PREFIX', 'Deductions'), deductionsDefault: tl('REF_PDF_DEDUCTION_DEFAULT', 'Applied deduction'), footer: tl('REF_PDF_FOOTER', 'Clearance Voucher verified by Library Manager. Subject to desk handover & key return audit.'), descHeaderLabel: tl('REF_PDF_DESC_HEADER', 'DESCRIPTION / PARTICULARS'), amountHeaderLabel: tl('REF_PDF_AMOUNT_HEADER', 'AMOUNT'), signatureLabel: tl('REF_PDF_SIGNATURE', 'Authorized Accounts Officer') }); toast.success(tl('REF_PDF_ROW_TOAST', `Downloaded clearance voucher PDF for ${refund.studentName}`, { name: refund.studentName }), { id: 'refund-table-voucher-downloaded' }); }} title={tl('REF_PDF_ROW_TITLE', 'Print / Download Refund Voucher PDF')} aria-label={tl('REF_PDF_ROW_ARIA', `Download refund voucher for ${refund.studentName}`, { name: refund.studentName })}>
          <FileText size={mobile ? 15 : 14} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <button type="button" data-testid={`admin_finance_refunds-row-${refund.id}-notify`} className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text hover:opacity-90 motion-safe:transition-opacity shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${mobile ? 'px-3' : ''}`} onClick={() => { const phoneDigits = (refund.studentPhone ?? '').replace(/\D/g, ''); if (phoneDigits.length < 7) { toast.error(tl('REF_WA_MISSING_PHONE', 'Student phone number is missing. Cannot open WhatsApp without a valid recipient.'), { id: 'refund-table-whatsapp-missing-phone' }); return; } const waMsg = buildRefundNotificationMessage(refund, true); const waUrl = buildWhatsAppLink(refund.studentPhone, waMsg); const popup = window.open(waUrl, '_blank', 'noopener,noreferrer'); if (!popup) { toast.error(tl('REF_WA_BLOCKED', 'Popup was blocked by the browser. Please allow popups to open WhatsApp.'), { id: 'refund-table-whatsapp-blocked' }); return; } popup.opener = null; if (refund.studentPhone) recordAdminManualWhatsappDispatch({ recipientPhone: refund.studentPhone, messageContent: waMsg, messageType: 'refund', branchId: refund.branchId }); toast.success(tl('REF_WA_ROW_TOAST', `Sent WhatsApp notification to ${refund.studentName}`, { name: refund.studentName }), { id: 'refund-table-whatsapp-sent' }); }} title={tl('REF_WA_ROW_TITLE', 'Send WhatsApp / SMS Notification')} aria-label={tl('REF_WA_ROW_ARIA', `Send notification to ${refund.studentName}`, { name: refund.studentName })}>
          <MessageSquare size={mobile ? 15 : 14} strokeWidth={2.2} aria-hidden="true" />
        </button>
        {onViewDetail && (
          <button type="button" data-testid={`admin_finance_refunds-row-${refund.id}-view`} className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${mobile ? 'px-3' : ''}`} onClick={() => onViewDetail(refund)} title={tl('REF_VIEW_ROW_TITLE', 'View refund voucher dialog')} aria-label={tl('REF_VIEW_ROW_ARIA', `View refund voucher for ${refund.studentName}`, { name: refund.studentName })}>
            <Eye size={mobile ? 15 : 14} strokeWidth={2.2} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function AdminFinanceRefundsTable({ refunds, isPending, selectedBranchName, onApprove, onReject, onViewDetail, onDisburse }: AdminFinanceRefundsTableProps) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const [sortField, setSortField] = useState<RefundSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const toggleSort = (field: RefundSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const sortedRefunds = useMemo(() => {
    if (!sortField) return refunds;
    return [...refunds].sort((a, b) => {
      const aVal = a[sortField]; const bVal = b[sortField];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (typeof aVal === 'string' && typeof bVal === 'string') { const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' }); return sortDirection === 'asc' ? cmp : -cmp; }
      if (typeof aVal === 'number' && typeof bVal === 'number') return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      return 0;
    });
  }, [refunds, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRefunds.length / pageSize));
  const effectivePage = Math.min(page, totalPages - 1);
  const paginated = useMemo(
    () => sortedRefunds.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize),
    [sortedRefunds, effectivePage, pageSize],
  );

  const renderSortableHeader = (field: RefundSortField, label: string, align: 'left' | 'right' | 'center' = 'left', extraClass = '') => {
    const isActive = sortField === field;
    const alignClass = align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start';
    const btnAlign = align === 'right' ? 'ms-auto' : align === 'center' ? 'mx-auto' : '';
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'} className={`py-3 px-4 whitespace-nowrap ${alignClass} ${extraClass}`}>
        <button type="button" onClick={() => toggleSort(field)} className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 cursor-pointer ${btnAlign}`} aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}>
          <span>{label}</span>
          {isActive ? (sortDirection === 'asc' ? <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" /> : <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />) : <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />}
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:hidden" aria-label={t('REFUND_TITLE')}>
        {isPending ? Array.from({ length: 3 }).map((_, idx) => <div key={`mobile-refund-skel-${idx + 1}`} className="h-40 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse" />) : paginated.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center"><p className="text-base font-semibold text-text-primary">{t('REFUND_EMPTY')}</p></div>
        ) : paginated.map((refund) => (
          <article key={`mobile-${refund.id}`} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div><div className="font-bold text-text-primary">{refund.studentName}</div><div className="font-mono text-xs text-text-secondary">{refund.smartId ?? '—'} · {refund.branchName ?? selectedBranchName ?? '—'}</div></div>
              <span className={ADMIN_FINANCE_REFUND_STATUS_BADGE[refund.status]}>{t(getAdminFinanceRefundStatusLabelKey(refund.status))}</span>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div><dt className="text-text-secondary">{t('NET_REFUND')}</dt><dd className="font-bold text-text-primary">{formatAdminFinanceApiAmount(refund.netRefund, refund.currencyCode, refund.amountUnit)}</dd></div>
              <div><dt className="text-text-secondary">{t('EXIT_DATE')}</dt><dd className="text-text-primary">{refund.exitDate ? formatDate(refund.exitDate) : '—'}</dd></div>
            </dl>
            <RefundRowActions refund={refund} mobile onApprove={onApprove} onReject={onReject} onDisburse={onDisburse} onViewDetail={onViewDetail} t={t} tl={tl} />
          </article>
        ))}
      </div>

      <div className="hidden md:block w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card overflow-x-auto">
        <table className="min-w-max w-full text-start">
          <thead>
            <tr className="h-12 bg-surface-highlight uppercase text-xs text-text-secondary font-semibold border-b border-border">
              {renderSortableHeader('studentName', t('STUDENT'), 'left', 'sticky start-0 z-20 bg-surface-highlight')}
              {renderSortableHeader('branchName', t('COL_BRANCH'))}
              {renderSortableHeader('exitDate', t('EXIT_DATE'))}
              {renderSortableHeader('depositHeld', t('DEPOSIT_HELD'), 'right')}
              {renderSortableHeader('deductionAmount', t('DEDUCTION'), 'right')}
              {renderSortableHeader('netRefund', t('NET_REFUND'), 'right')}
              {renderSortableHeader('status', t('STATUS'))}
              {renderSortableHeader('paymentMethod', t('PROCESSING'))}
            </tr>
          </thead>
          <tbody>
            {isPending ? Array.from({ length: 5 }).map((_, index) => (
              <tr key={`refund-skeleton-${index}`} className="h-12 border-b border-border text-text-primary">
                {Array.from({ length: 8 }).map((__, columnIndex) => <td key={`refund-skeleton-${index}-${columnIndex}`} className="py-3 px-4"><div className="motion-safe:animate-pulse rounded-sm bg-skeleton-base h-4 w-16" /></td>)}
              </tr>
            )) : refunds.length === 0 ? (
              <tr><td colSpan={8}><div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center"><p className="text-base font-semibold text-text-primary">{t('REFUND_EMPTY')}</p></div></td></tr>
            ) : paginated.map((refund) => (
              <tr key={refund.id} className="group h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                <td className="py-3 px-4 sticky start-0 z-10 bg-card border-e border-border"><div className="text-sm font-semibold text-text-primary">{refund.studentName}</div><div className="text-xs text-text-secondary">{refund.smartId}</div></td>
                <td className="py-3 px-4 text-xs text-text-secondary"><span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-primary whitespace-nowrap"><Building2 size={12} className="text-primary-text shrink-0" aria-hidden="true" /><span>{refund.branchName ?? selectedBranchName ?? '—'}</span></span></td>
                <td className="py-3 px-4 text-xs text-text-secondary">{refund.exitDate ? formatDate(refund.exitDate) : '—'}</td>
                <td className="py-3 px-4 text-end font-semibold text-sm text-text-primary">{formatAdminFinanceApiAmount(refund.depositHeld, refund.currencyCode ?? 'INR', refund.amountUnit ?? 'major')}</td>
                <td className={`py-3 px-4 text-end ${refund.deductionAmount > 0 ? 'text-danger-text' : 'text-text-secondary'}`}>{refund.deductionAmount > 0 ? `-${formatAdminFinanceApiAmount(refund.deductionAmount, refund.currencyCode ?? 'INR', refund.amountUnit ?? 'major')}` : t('NONE')}</td>
                <td className="py-3 px-4 text-end font-semibold text-success-text">{formatAdminFinanceApiAmount(refund.netRefund, refund.currencyCode ?? 'INR', refund.amountUnit ?? 'major')}</td>
                <td className="py-3 px-4"><span className={ADMIN_FINANCE_REFUND_STATUS_BADGE[refund.status]}>{t(getAdminFinanceRefundStatusLabelKey(refund.status))}</span></td>
                <td className="py-3 px-4 text-xs text-text-secondary"><RefundRowActions refund={refund} onApprove={onApprove} onReject={onReject} onDisburse={onDisburse} onViewDetail={onViewDetail} t={t} tl={tl} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AdminTablePagination page={effectivePage} pageSize={pageSize} totalRows={refunds.length} onPageChange={setPage} onPageSizeChange={(newPageSize) => { setPageSize(newPageSize); setPage(0); }} labels={{ showing: tl('REF_PAG_SHOWING', 'Showing'), of: tl('REF_PAG_OF', 'of'), results: tl('REF_PAG_RESULTS', 'results'), rowsPerPage: tl('REF_PAG_ROWS', 'Rows per page:'), previous: tl('REF_PAG_PREV', 'Previous'), next: tl('REF_PAG_NEXT', 'Next'), page: tl('REF_PAG_PAGE', 'Page') }} />
    </div>
  );
}

export default AdminFinanceRefundsTable;
