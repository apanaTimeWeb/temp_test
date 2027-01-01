'use client';
// RESPONSIBILITY: AdminFinancePaymentsPage component owned by admin_finance; responsibility folder: components.

import { AdminFinanceFinesWaiversPanel } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinanceFinesWaiversPanel';
import { AdminFinancePaymentInvoiceModal } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentInvoiceModal';
import { AdminFinancePaymentReceiptModal } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentReceiptModal';
import { AdminFinancePaymentRecordButton } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentRecordButton';
import { AdminFinancePaymentReverseButton } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentReverseButton';
import { AdminFinancePaymentsKpiGrid } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentsKpiGrid';
import { AdminFinancePaymentsMobileCards } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentsMobileCards';
import useAdminFinancePaymentsQuery from '@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsQuery';
import type { AdminFinancePaymentApiRecord } from '@/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchema';
import type { AdminFinancePayment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsComponentTypes';
import { buildAdminFinancePaymentsCsv } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsCsvUtils';
import { resolvePaymentMajorAmount } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinanceInvoiceCalculations';
import { formatAdminFinanceApiAmount, formatDate, isHiddenNonValidPaymentStatus, matchesAdminFinancePaymentDateRange, resolvePaymentStatusBadgeClass, resolvePaymentStatusLabel } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormat';
import { buildWhatsAppLink, downloadPaymentInvoicePdf } from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsPdf';
import { printFinancePaymentsLedger } from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsPrintLedger';
import { exportFinancePaymentsExcel, openFinanceMailtoClient } from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsSpreadsheetAndReceipt';
import { resolveAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/resolveAdminFinancePaymentsErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { DataGrid, type DataGridCellParams, type DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { Calendar, CreditCard, Download, FileSpreadsheet, FileText, Mail, MessageSquare, Printer, Receipt, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

const ADMIN_FINANCE_MODE_BADGE: Record<AdminFinancePayment['mode'], string> = {
  cash: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-success-text',
  upi: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-primary-text',
  card: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-purple-text bg-purple-bg px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-purple-text',
  bank: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-info bg-info-bg px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-info-text',
  unknown: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-text-secondary',
};

const MODE_OPTIONS = ['all', 'cash', 'upi', 'card', 'bank', 'unknown'] as const;
const parseModeFilter = (val: string): (typeof MODE_OPTIONS)[number] => MODE_OPTIONS.find((item) => item === val) ?? 'all';
function mapAdminFinancePayment(record: AdminFinancePaymentApiRecord): AdminFinancePayment {
  const norm = record.status?.trim().toLowerCase() ?? '';
  const status: AdminFinancePayment['status'] = ['completed', 'valid', 'paid'].includes(norm) ? 'valid' : norm === 'reversed' ? 'reversed' : norm === 'refunded' ? 'refunded' : norm === 'void' || norm === 'voided' ? 'voided' : norm === 'pending' ? 'pending' : norm === 'deleted' ? 'deleted' : 'unknown';
  const rec = record as Record<string, unknown>;
  return {
    id: record.id, receiptNumber: record.receiptNumber ?? '—', date: record.date, studentName: record.studentName, smartId: record.smartId ?? '—',
    amount: record.amount, currencyCode: record.currencyCode ?? 'INR', amountUnit: record.amountUnit ?? 'major', mode: record.mode ?? 'unknown',
    txnId: record.txnId, lateFee: record.lateFee, receivedBy: record.receivedBy ?? '—', status, deletionReason: record.deletionReason,
    branch: (rec.branch as string) || (rec.branchName as string) || undefined, studentPhone: (rec.studentPhone as string) || (rec.phone as string) || '', studentEmail: (rec.email as string) || (rec.studentEmail as string) || '', remark: record.remark,
  };
}
export function AdminFinancePaymentsPage() {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-finance-admin-finance-payments-page-1-page', 0);
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = useCallback((k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f), [t]);
  const [modeFilter, setModeFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | AdminFinancePayment['mode']>('modeFilter', 'all', { validValues: ['all', 'cash', 'upi', 'card', 'bank', 'unknown'] });
  const [showDeleted, setShowDeleted] = useState(false), [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [timeRange, setTimeRange] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'today' | 'this_week' | 'this_month' | 'custom'>('timeRange', 'all', { validValues: ['all', 'today', 'this_week', 'this_month', 'custom'] });
  const [customStartDate, setCustomStartDate] = useState(''), [customEndDate, setCustomEndDate] = useState('');
  const [receiptModalPayment, setReceiptModalPayment] = useState<AdminFinancePayment | null>(null), [invoiceModalPayment, setInvoiceModalPayment] = useState<AdminFinancePayment | null>(null), [ledgerTab, setLedgerTab] = useState<'payments' | 'fines'>('payments');
  const { selectedBranchId, selectedBranch, isAllBranches } = useAdminBranch();
  const prevBranchRef = useRef<string | undefined>(selectedBranchId);
  useEffect(() => {
    if (prevBranchRef.current !== selectedBranchId) {
      prevBranchRef.current = selectedBranchId;
      setUrlTablePage0(0);
    }
  }, [selectedBranchId, setUrlTablePage0]);

  const paymentsQuery = useAdminFinancePaymentsQuery({ branchId: selectedBranchId });
  const refetchPayments = paymentsQuery.refetch;
  const rawPayments = useMemo(() => paymentsQuery.data ?? [], [paymentsQuery.data]);
  const allPayments = useMemo(() => rawPayments.map(mapAdminFinancePayment), [rawPayments]);
  const isPending = paymentsQuery.isPending && !rawPayments.length;
  const loadError = paymentsQuery.isError && !rawPayments.length
    ? resolveAdminFinancePaymentsErrorMessage(paymentsQuery.error, {
        network: t('PAYMENT_ERROR_NETWORK'),
        timeout: t('PAYMENT_ERROR_TIMEOUT'),
        generic: t('PAYMENT_LOAD_ERROR'),
      })
    : null;

  // Branch + explicit timeRange scope (unfiltered by search, mode, or showDeleted) so KPI cards stay accurate during ledger search.
  const branchScopedPayments = useMemo(() => allPayments.filter((payment) => {
    let branchMatch = true;
    if (!isAllBranches && selectedBranchId.toUpperCase() !== 'ALL' && selectedBranch) {
      const pBranch = payment.branch?.toLowerCase().trim() ?? '';
      const sName = (selectedBranch.name ?? '').toLowerCase().trim();
      const sId = (selectedBranch.id ?? '').toLowerCase().trim();
      const sCode = (selectedBranch.code ?? '').toLowerCase().trim();
      branchMatch = Boolean(pBranch) && ((Boolean(sName) && pBranch === sName) || (Boolean(sId) && pBranch === sId) || (Boolean(sCode) && pBranch === sCode));
    }
    return branchMatch && matchesAdminFinancePaymentDateRange(payment.date, timeRange, customStartDate, customEndDate);
  }), [allPayments, isAllBranches, selectedBranchId, selectedBranch, timeRange, customStartDate, customEndDate]);

  const visible = useMemo(() => branchScopedPayments.filter((payment) => {
    const q = search.trim().toLowerCase();
    const searchMatch = !q || payment.studentName.toLowerCase().includes(q) || payment.smartId.toLowerCase().includes(q) || payment.receiptNumber.toLowerCase().includes(q) || Boolean(payment.txnId?.toLowerCase().includes(q));
    return (modeFilter === 'all' || payment.mode === modeFilter) && (showDeleted || !isHiddenNonValidPaymentStatus(payment.status)) && searchMatch;
  }), [branchScopedPayments, modeFilter, showDeleted, search]);

  const hasActiveFilters = search.trim() !== '' || modeFilter !== 'all' || showDeleted || timeRange !== 'all' || customStartDate !== '' || customEndDate !== '';
  const timeRangeLabel = timeRange === 'all' ? t('RANGE_ALL_TIME') : timeRange === 'today' ? t('RANGE_TODAY') : timeRange === 'this_week' ? t('RANGE_THIS_WEEK') : timeRange === 'this_month' ? t('RANGE_THIS_MONTH') : t('RANGE_CUSTOM');

  const kpiStats = useMemo(() => {
    const validPayments = branchScopedPayments.filter((p) => p.status === 'valid');
    const totalByCurr = new Map<string, number>();
    const digitalByCurr = new Map<string, number>();
    const lateFeeByCurr = new Map<string, number>();
    let digitalCount = 0;
    for (const p of validPayments) {
      const curr = (p.currencyCode ?? 'INR').toUpperCase();
      const baseMajor = resolvePaymentMajorAmount(p.amount, curr, p.amountUnit ?? 'major');
      const lateMajor = resolvePaymentMajorAmount(p.lateFee ?? 0, curr, p.amountUnit ?? 'major');
      totalByCurr.set(curr, (totalByCurr.get(curr) ?? 0) + baseMajor + lateMajor);
      lateFeeByCurr.set(curr, (lateFeeByCurr.get(curr) ?? 0) + lateMajor);
      if (p.mode === 'upi' || p.mode === 'card' || p.mode === 'bank') {
        digitalByCurr.set(curr, (digitalByCurr.get(curr) ?? 0) + baseMajor + lateMajor);
        digitalCount += 1;
      }
    }
    const currencies = Array.from(totalByCurr.keys());
    const primaryCurrency = currencies[0] ?? 'INR';
    const primaryTotal = totalByCurr.get(primaryCurrency) ?? 0;
    const primaryDigital = digitalByCurr.get(primaryCurrency) ?? 0;
    const digitalShare = currencies.length > 1
      ? (validPayments.length > 0 ? Math.round((digitalCount / validPayments.length) * 100) : 0)
      : (primaryTotal > 0 ? Math.round((primaryDigital / primaryTotal) * 100) : 0);
    const formatMap = (map: Map<string, number>): string =>
      currencies.length === 0
        ? formatAdminFinanceApiAmount(0, 'INR', 'major')
        : currencies.map((curr) => formatAdminFinanceApiAmount(map.get(curr) ?? 0, curr, 'major')).join(' · ');
    return {
      totalCollected: formatMap(totalByCurr),
      validCount: validPayments.length,
      digitalShare,
      totalLateFee: formatMap(lateFeeByCurr),
    };
  }, [branchScopedPayments]);

  const handleExport = () => {
    const csv = buildAdminFinancePaymentsCsv(visible, { receipt: t('CSV_RECEIPT'), date: t('CSV_DATE'), student: t('CSV_STUDENT'), smartId: t('CSV_SMART_ID'), amount: t('CSV_AMOUNT'), currency: t('CSV_CURRENCY'), amountUnit: t('CSV_AMOUNT_UNIT'), mode: t('CSV_MODE'), lateFee: t('CSV_LATE_FEE'), receivedBy: t('CSV_RECEIVED_BY'), status: t('CSV_STATUS'), remark: 'Remark' });
    const href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href, download: 'admin-finance-payments.csv', hidden: true });
    document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    toast.success(t('CSV_DOWNLOADED'), { id: 'admin_finance-finance_payments-components-AdminFinancePaymentsPage-toast-98-1' });
  };

  const handleDownloadPdf = useCallback((p: AdminFinancePayment) => { downloadPaymentInvoicePdf(p); toast.success(tl('PAY_PDF_DOWNLOADING', `Downloading Tax Invoice PDF (${p.receiptNumber})`, { number: p.receiptNumber }), { id: 'admin-finance-payments-row-pdf' }); }, [tl]);
  const handleEmailReceipt = useCallback((p: AdminFinancePayment) => {
    if (!p.studentEmail) { toast.error(t('EMAIL_MISSING'), { id: 'admin-finance-payments-email-missing' }); return; }
    openFinanceMailtoClient(p.studentEmail, `Fee Payment Receipt - ${p.receiptNumber}`, `Dear ${p.studentName},\n\nThank you for your fee payment!\n\nReceipt No: ${p.receiptNumber}\nDate: ${formatDate(p.date)}\nAmount: ${formatAdminFinanceApiAmount(p.amount + (p.lateFee ?? 0), p.currencyCode, p.amountUnit)}\nPayment Mode: ${p.mode.toUpperCase()}\nStatus: Verified & Confirmed.\n\nAccounts Division`);
  }, [t]);
  const handleShareWhatsApp = useCallback((p: AdminFinancePayment) => {
    const late = p.lateFee ?? 0;
    const breakdown = late > 0 ? `\nBase Fee: ${formatAdminFinanceApiAmount(p.amount, p.currencyCode, p.amountUnit)}\nLate Fee: ${formatAdminFinanceApiAmount(late, p.currencyCode, p.amountUnit)}` : '';
    const text = `Hello ${p.studentName}${p.smartId && p.smartId !== '—' ? ` (${p.smartId})` : ''}, thank you for your payment!\nReceipt No: ${p.receiptNumber}${p.branch ? `\nBranch: ${p.branch}` : ''}\nDate: ${formatDate(p.date)}${breakdown}\nTotal Paid: ${formatAdminFinanceApiAmount(p.amount + late, p.currencyCode, p.amountUnit)}\nMode: ${p.mode.toUpperCase()}${p.txnId ? `\nTxn ID: ${p.txnId}` : ''}\nStatus: Verified & Confirmed.`;
    const popup = window.open(buildWhatsAppLink(p.studentPhone, text), '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    if (p.studentPhone) recordAdminManualWhatsappDispatch({ recipientPhone: p.studentPhone, messageContent: text, messageType: 'fee_receipt', branchId: !isAllBranches ? selectedBranchId : undefined });
  }, [isAllBranches, selectedBranchId]);
  const renderModeLabel = useCallback((mode: AdminFinancePayment['mode']) => mode === 'cash' ? t('CASH') : mode === 'upi' ? t('UPI') : mode === 'card' ? t('CARD') : mode === 'bank' ? t('BANK_TRANSFER') : t('UNKNOWN'), [t]);

  const columns = useMemo<readonly DataGridColumn<AdminFinancePayment>[]>(() => [
    { field: 'receiptNumber', headerName: t('RECEIPT_NUMBER'), width: 120, sortable: true, cellRenderer: (params: DataGridCellParams<AdminFinancePayment>) => <span className={`font-mono text-xs text-text-secondary font-medium truncate block ${isHiddenNonValidPaymentStatus(params.data.status) ? 'line-through opacity-50' : ''}`} title={String(params.value ?? '—')}>{String(params.value ?? '—')}</span> },
    { field: 'date', headerName: t('DATE'), width: 98, sortable: true, valueFormatter: (params: DataGridCellParams<AdminFinancePayment>) => formatDate(String(params.value ?? '')) },
    { field: 'studentName', headerName: t('STUDENT'), flex: 1, minWidth: 145, sortable: true, cellRenderer: (params: DataGridCellParams<AdminFinancePayment>) => <div className={`py-1 min-w-0 ${isHiddenNonValidPaymentStatus(params.data.status) ? 'opacity-50' : ''}`}><div className="truncate text-sm font-semibold text-text-primary">{String(params.value ?? '—')}</div><div className="truncate text-xs text-text-secondary">{params.data.smartId}</div></div> },
    { field: 'amount', headerName: t('AMOUNT'), width: 102, sortable: true, valueFormatter: (params: DataGridCellParams<AdminFinancePayment>) => formatAdminFinanceApiAmount(params.data.amount + (params.data.lateFee ?? 0), params.data.currencyCode, params.data.amountUnit) },
    { field: 'mode', headerName: t('MODE'), width: 92, sortable: true, cellRenderer: (params: DataGridCellParams<AdminFinancePayment>) => <span className={ADMIN_FINANCE_MODE_BADGE[params.data.mode]}>{renderModeLabel(params.data.mode)}</span> },
    { field: 'txnId', headerName: t('TXN_ID'), width: 106, sortable: true, cellRenderer: (params: DataGridCellParams<AdminFinancePayment>) => <span className="block truncate font-mono text-xs text-text-secondary" title={String(params.value ?? '—')}>{String(params.value ?? '—')}</span> },
    { field: 'lateFee', headerName: t('LATE_FEE'), width: 90, sortable: true, cellRenderer: (params: DataGridCellParams<AdminFinancePayment>) => { const amount = typeof params.value === 'number' ? params.value : null; return <span className={amount !== null && amount > 0 ? 'text-warning-text font-bold' : 'text-text-secondary'}>{amount === null ? '—' : formatAdminFinanceApiAmount(amount, params.data.currencyCode, params.data.amountUnit)}</span>; } },
    { field: 'status', headerName: t('STATUS'), width: 104, sortable: true, cellRenderer: (params: DataGridCellParams<AdminFinancePayment>) => <span className={`inline-flex min-h-6 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold capitalize whitespace-nowrap ${resolvePaymentStatusBadgeClass(params.data.status)}`}>{resolvePaymentStatusLabel(params.data.status, { valid: t('VALID'), deleted: t('DELETED'), unknown: t('UNKNOWN') })}</span> },
    {
      headerName: t('ACTIONS'), width: 292, sortable: false,
      cellRenderer: (params: DataGridCellParams<AdminFinancePayment>) => params.data.status === 'valid' ? (
        <div className="flex flex-nowrap items-center gap-1 py-1">
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border-focus bg-primary-subtle text-primary-text hover:opacity-90 motion-safe:transition-opacity shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={(e) => { e.stopPropagation(); setReceiptModalPayment(params.data); }} aria-label={t('VIEW_RECEIPT', { number: params.data.receiptNumber })} title="View receipt (80mm)"><Receipt size={15} strokeWidth={2.2} aria-hidden="true" /></button>
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text hover:opacity-90 motion-safe:transition-opacity shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={(e) => { e.stopPropagation(); setInvoiceModalPayment(params.data); }} aria-label={t('VIEW_INVOICE', { number: params.data.receiptNumber })} title="View Tax Invoice"><FileText size={15} strokeWidth={2.2} aria-hidden="true" /></button>
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text hover:opacity-90 motion-safe:transition-opacity shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title="Direct PDF Download" aria-label={`Download PDF invoice for ${params.data.receiptNumber}`} onClick={(e) => { e.stopPropagation(); handleDownloadPdf(params.data); }}><Download size={15} strokeWidth={2.2} aria-hidden="true" /></button>
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text hover:opacity-90 motion-safe:transition-opacity shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title="Email Receipt to Student" aria-label={`Email receipt ${params.data.receiptNumber} to ${params.data.studentName}`} onClick={(e) => { e.stopPropagation(); handleEmailReceipt(params.data); }}><Mail size={15} strokeWidth={2.2} aria-hidden="true" /></button>
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text hover:opacity-90 motion-safe:transition-opacity shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title="Share receipt via WhatsApp (auto phone prefilled)" aria-label={`Share receipt ${params.data.receiptNumber} with ${params.data.studentName} on WhatsApp`} onClick={(e) => { e.stopPropagation(); handleShareWhatsApp(params.data); }}><MessageSquare size={15} strokeWidth={2.2} aria-hidden="true" /></button>
          <AdminFinancePaymentReverseButton paymentId={String(params.data.id)} receiptNumber={params.data.receiptNumber} onSuccess={() => void refetchPayments()} />
        </div>
      ) : null,
    },
  ], [t, handleDownloadPdf, handleEmailReceipt, handleShareWhatsApp, renderModeLabel, refetchPayments]);

  return (
    <div className="space-y-6 pb-10">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text"><CreditCard className="h-3.5 w-3.5" aria-hidden="true" /> {tl('PAY_HEADER_BADGE', 'Library Fee Collections')}</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-highlight px-2.5 py-0.5 text-xs font-mono text-text-secondary">{tl('SCOPE_LABEL', 'Scope:')} <span className="text-primary-text font-semibold">{timeRangeLabel}</span></span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('PAYMENT_TITLE')}</h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('PAYMENT_SUBTITLE')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-surface-highlight p-2 shadow-card">
            <div className="flex flex-wrap items-center rounded-lg bg-card p-1 border border-border">
              {(['all', 'today', 'this_week', 'this_month', 'custom'] as const).map((r) => (
                <button key={r} type="button" aria-pressed={timeRange === r} onClick={() => { setTimeRange(r); setUrlTablePage0(0); }} className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${timeRange === r ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`}>
                  {r === 'all' ? t('RANGE_ALL_TIME') : r === 'today' ? t('RANGE_TODAY') : r === 'this_week' ? t('RANGE_THIS_WEEK') : r === 'this_month' ? t('RANGE_THIS_MONTH') : <><Calendar className="h-3 w-3" aria-hidden="true" />{t('RANGE_CUSTOM')}</>}
                </button>
              ))}
            </div>
            {timeRange === 'custom' && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <input id="adm-finance-payments-page-custom-start-date" name="adm-finance-payments-page-custom-start-date" type="date" value={customStartDate} onChange={(e) => { setCustomStartDate(e.target.value); setUrlTablePage0(0); }} aria-label={t('START_DATE')} className="min-h-11 rounded-lg border border-border-input bg-input px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
                <span className="text-text-secondary">{t('DATE_TO')}</span>
                <input id="adm-finance-payments-page-custom-end-date" name="adm-finance-payments-page-custom-end-date" type="date" value={customEndDate} onChange={(e) => { setCustomEndDate(e.target.value); setUrlTablePage0(0); }} aria-label={t('END_DATE')} className="min-h-11 rounded-lg border border-border-input bg-input px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={tl('PAY_TABLIST_ARIA', 'Finance payments view')}>
        <button id="finance-tab-payments" type="button" role="tab" aria-selected={ledgerTab === 'payments'} aria-controls="finance-panel-payments" onClick={() => setLedgerTab('payments')} className={`min-h-11 rounded-xl border px-4 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${ledgerTab === 'payments' ? 'border-primary bg-primary text-on-primary' : 'border-border bg-card text-text-secondary hover:bg-surface-hover'}`}>{tl('PAY_TAB_LEDGER', 'Payments Ledger')}</button>
        <button id="finance-tab-fines" type="button" role="tab" aria-selected={ledgerTab === 'fines'} aria-controls="finance-panel-fines" onClick={() => setLedgerTab('fines')} className={`min-h-11 rounded-xl border px-4 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${ledgerTab === 'fines' ? 'border-primary bg-primary text-on-primary' : 'border-border bg-card text-text-secondary hover:bg-surface-hover'}`}>{tl('PAY_TAB_FINES', 'Fines & Waivers Audit')}</button>
      </div>
      {ledgerTab === 'fines' ? (
        <div id="finance-panel-fines" role="tabpanel" aria-labelledby="finance-tab-fines"><AdminFinanceFinesWaiversPanel branchId={selectedBranchId} /></div>
      ) : (
      <div id="finance-panel-payments" role="tabpanel" aria-labelledby="finance-tab-payments" className="space-y-6">
      <AdminFinancePaymentsKpiGrid totalCollected={kpiStats.totalCollected} validCount={kpiStats.validCount} digitalShare={kpiStats.digitalShare} totalLateFee={kpiStats.totalLateFee} timeRangeLabel={timeRangeLabel} />

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
        <div className="relative flex-1 min-w-52 max-w-sm">
          <label className="sr-only" htmlFor="finance-payment-search">{t('SEARCH_PLACEHOLDER')}</label>
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input id="finance-payment-search" aria-label={t('SEARCH_PLACEHOLDER')} maxLength={100} type="text" placeholder={t('SEARCH_PLACEHOLDER')} value={search} onChange={(e) => { setSearch(e.target.value); setUrlTablePage0(0); }} className="min-h-11 w-full rounded-lg border border-border-input bg-input ps-9 pe-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
        </div>
        <label className="sr-only" htmlFor="finance-payment-mode">{t('FILTER_PAYMENT_MODE')}</label>
        <select id="finance-payment-mode" className="min-h-11 rounded-lg border border-border-input bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-36 cursor-pointer" value={modeFilter} onChange={(event) => { setModeFilter(parseModeFilter(event.target.value)); setUrlTablePage0(0); }}>
          <option value="all">{t('ALL_MODES')}</option>
          <option value="cash">{t('CASH')}</option>
          <option value="upi">{t('UPI')}</option>
          <option value="card">{t('CARD')}</option>
          <option value="bank">{t('BANK_TRANSFER')}</option>
          <option value="unknown">{t('UNKNOWN_UNAVAILABLE')}</option>
        </select>
        <label className="flex min-h-11 items-center gap-2 text-xs text-text-secondary cursor-pointer select-none px-1">
          <input id="adm-finance-payments-page-checkbox" name="adm-finance-payments-page-checkbox" type="checkbox" checked={showDeleted} onChange={(event) => { setShowDeleted(event.target.checked); setUrlTablePage0(0); }} className="rounded" />{t('SHOW_DELETED')}
        </label>
        {hasActiveFilters && <button type="button" onClick={() => { setSearch(''); setModeFilter('all'); setShowDeleted(false); setTimeRange('all'); setCustomStartDate(''); setCustomEndDate(''); setUrlTablePage0(0); }} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer" title={t('RESET_FILTERS')}>{t('RESET_FILTERS')}</button>}
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-secondary">{t('SHOWING_COUNT', { visible: visible.length, total: allPayments.length, range: timeRangeLabel })}</span>
          <AdminFinancePaymentRecordButton onSuccess={() => void paymentsQuery.refetch()} />
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer" onClick={handleExport} disabled={isPending || Boolean(loadError) || visible.length === 0} aria-label={t('EXPORT_ARIA')} title="Export Payments to CSV"><Download size={14} strokeWidth={2} className="text-info-text" aria-hidden="true" />{t('EXPORT_CSV')}</button>
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer" onClick={() => exportFinancePaymentsExcel(visible)} disabled={isPending || Boolean(loadError) || visible.length === 0} title={t('EXPORT_EXCEL')}><FileSpreadsheet size={14} strokeWidth={2} className="text-success-text" aria-hidden="true" /><span>{tl('PAY_EXCEL_SHORT', 'Excel')}</span></button>
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer" onClick={() => printFinancePaymentsLedger(visible, selectedBranch ? selectedBranch.name : tl('ALL_BRANCHES', 'All Branches'), timeRangeLabel, kpiStats.totalCollected)} disabled={isPending || Boolean(loadError) || visible.length === 0} title={tl('PAY_PRINT_TITLE', 'Print Payments Ledger')}><Printer size={14} strokeWidth={2} className="text-info-text" aria-hidden="true" /><span>{tl('PAY_PRINT_SHORT', 'Print')}</span></button>
        </div>
      </div>

      {loadError ? (
        <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center" role="alert">
          <p className="text-base font-semibold text-text-primary">{t('PAYMENT_UNABLE')}</p>
          <p className="text-xs text-text-secondary">{loadError}</p>
          <button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-3.5 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 bg-card text-text-primary hover:bg-surface-hover mt-3" onClick={() => void paymentsQuery.refetch()} disabled={paymentsQuery.isFetching}>{t('RETRY')}</button>
        </div>
      ) : isPending ? (
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card p-4" role="status" aria-label={t('LOADING_PAYMENTS')}><div className="motion-safe:animate-pulse rounded-sm bg-skeleton-base h-96 w-full" /></div>
      ) : (
        <div className="space-y-3">
          <AdminFinancePaymentsMobileCards
            payments={visible}
            allPaymentsCount={allPayments.length}
            page={urlTablePage0}
            pageSize={25}
            timeRangeLabel={timeRangeLabel}
            selectedBranchName={selectedBranch?.name}
            modeBadgeClass={ADMIN_FINANCE_MODE_BADGE}
            renderModeLabel={renderModeLabel}
            onPageChange={setUrlTablePage0}
            onViewReceipt={setReceiptModalPayment}
            onViewInvoice={setInvoiceModalPayment}
            onDownloadPdf={handleDownloadPdf}
            onEmailReceipt={handleEmailReceipt}
            onShareWhatsApp={handleShareWhatsApp}
            onReversed={() => void refetchPayments()}
          />
          <div className="hidden md:block min-w-0 rounded-xl border border-border bg-card shadow-card">
            <div className="min-w-0 rounded-lg bg-card" aria-busy={false}>
              <DataGrid rowData={visible} columnDefs={columns} rowHeight={64} pagination pageSize={25} emptyMessage={visible.length === 0 && allPayments.length > 0 ? `No payments found for ${timeRangeLabel} in ${selectedBranch?.name ?? 'the selected view'}.` : t('PAYMENT_EMPTY')} page={urlTablePage0} onPageChange={setUrlTablePage0} />
            </div>
            <p className="text-xs text-text-secondary mt-2 px-4 pb-3">{t('MOBILE_PAYMENT_NOTE')}</p>
          </div>
        </div>
      )}

      <AdminFinancePaymentReceiptModal payment={receiptModalPayment} isOpen={Boolean(receiptModalPayment)} onClose={() => setReceiptModalPayment(null)} />
      <AdminFinancePaymentInvoiceModal payment={invoiceModalPayment} isOpen={Boolean(invoiceModalPayment)} onClose={() => setInvoiceModalPayment(null)} />
      </div>
      )}
    </div>
  );
}
