'use client';

// RESPONSIBILITY: Main outstanding revenue & dunning screen with double-verified financial late fee (Rule 71), DTO filters, zero cross-imports, and EN/HI i18n.
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  AlertOctagon, AlertTriangle, BarChart3, Clock, CreditCard,
  Download, Receipt, RefreshCw, RotateCcw, Send, ShieldAlert, TrendingUp,
} from 'lucide-react';
import type { BillingOutstandingFilterParams } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api';
import { SuperadminBillingRevenueReportsPagination } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingRevenueReportsPagination';
import SuperadminBillingRevenueReportsEmptyState from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingRevenueReportsEmptyState';
import SuperadminBillingRevenueReportsSectionBoundary from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingRevenueReportsSectionBoundary';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/config/superadmin_billing_revenue_reports.url_config';
import { useSuperadminBillingRevenueReportsData } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/hooks/useSuperadminBillingRevenueReportsData';
import { useSuperadminBillingRevenueReportsConfirm } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/hooks/useSuperadminBillingRevenueReportsConfirm';
import { BillingRevenueReportsRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsError';
import { downloadOverdueAgingCsv } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsExportUtils';
import { displayValue, FormatCurrency, maskSensitivePhone } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsFormatters';

const LATE_FEE_MINOR = 50000;

export default function SuperadminBillingOutstandingRevenueReports() {
  const tCopy = useTranslations('SUPERADMIN_BILLING_REVENUE_REPORTS');
  const locale = useLocale();
  const confirm = useSuperadminBillingRevenueReportsConfirm();
  const [agingFilter, setAgingFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const apiFilters = useMemo<BillingOutstandingFilterParams>(() => ({
    ...(agingFilter ? { agingBucket: agingFilter as BillingOutstandingFilterParams['agingBucket'] } : {}),
    ...(statusFilter ? { status: statusFilter as BillingOutstandingFilterParams['status'] } : {}),
  }), [agingFilter, statusFilter]);

  const {
    records, kpis, isLoading, isFetching, isError, error, refetch,
    isApplyingLateFee, applyingInvoiceId, applyLateFee,
  } = useSuperadminBillingRevenueReportsData(apiFilters);

  const totalPages = Math.max(1, Math.ceil(records.length / Math.max(1, pageSize)));
  const safePage = Math.min(page, totalPages - 1);
  const paginatedRecords = useMemo(
    () => records.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [records, safePage, pageSize],
  );
  const errorBannerText = useMemo(() => {
    const status = error instanceof BillingRevenueReportsRequestError ? error.statusCode : 0;
    if (status === 401) return tCopy('LOAD_ERROR_401');
    if (status === 403) return tCopy('LOAD_ERROR_403');
    if (status === 404) return tCopy('LOAD_ERROR_404');
    if (status === 408 || status === 504) return tCopy('LOAD_ERROR_TIMEOUT');
    return tCopy('LOAD_ERROR');
  }, [error, tCopy]);

  const fmt = (inr: number) => FormatCurrency(Math.round((Number.isFinite(inr) ? inr : 0) * 100), 'INR', locale);
  const lateFeeLabel = FormatCurrency(LATE_FEE_MINOR, 'INR', locale);
  const hasFilters = Boolean(agingFilter || statusFilter);
  const resetFilters = () => { setAgingFilter(''); setStatusFilter(''); setPage(0); };

  const handleSendReminder = (tenant: string, invoiceId: string, amount: number, phone: string) => {
    let digits = (phone || '').trim().replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    if (!digits) {
      toast.error(tCopy('DUNNING_MISSING_PHONE', { tenant }), { id: `superadmin:billing_revenue_reports:dunning-missing:${tenant}` });
      return;
    }
    const normalized = digits.length === 10 ? `91${digits}` : digits;
    const msg = `Hello ${tenant}, gentle payment reminder for overdue Smart Library invoice ${invoiceId} (${fmt(amount)}). Kindly clear dues to avoid service interruption.`;
    const popup = window.open(`https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    toast.success(tCopy('DUNNING_OPENED', { tenant, phone: maskSensitivePhone(phone) }), { id: `superadmin:billing_revenue_reports:dunning:${tenant}` });
  };

  const handleApplyLateFee = async (tenant: string, invoiceId: string) => {
    const ok = await confirm(
      tCopy('CONFIRM_MESSAGE', { fee: lateFeeLabel, invoiceId, tenant }),
      { destructive: true },
    );
    if (!ok) return;
    await applyLateFee(invoiceId);
  };

  const startIdx = records.length === 0 ? 0 : safePage * pageSize + 1;
  const endIdx = Math.min((safePage + 1) * pageSize, records.length);
  const showingLabel = records.length === 0
    ? tCopy('PAGINATION_ZERO')
    : tCopy('PAGINATION_SHOWING', { start: startIdx, end: endIdx, total: records.length });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto text-xs font-semibold">
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.invoices} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <Receipt size={14} aria-hidden="true" /> <span>{tCopy('NAV_INVOICES')}</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.transactions} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <CreditCard size={14} aria-hidden="true" /> <span>{tCopy('NAV_TRANSACTIONS')}</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.root} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-on-primary shadow-card whitespace-nowrap">
          <BarChart3 size={14} aria-hidden="true" /> <span>{tCopy('NAV_REVENUE')}</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card shadow-card">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <BarChart3 className="text-primary-text" size={20} aria-hidden="true" />
            <h1 className="text-lg font-bold text-text-primary tracking-tight">{tCopy('TITLE')}</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-border">
              <AlertTriangle size={11} aria-hidden="true" /> {tCopy('BADGE_DUNNING')}
            </span>
          </div>
          <p className="text-xs text-text-secondary">{tCopy('SUBTITLE')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button type="button" onClick={() => void refetch()} disabled={isLoading || isFetching} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all">
            <RefreshCw size={13} className={isLoading || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} aria-hidden="true" />
            <span>{tCopy('BTN_REFRESH')}</span>
          </button>
          <button type="button" onClick={() => { downloadOverdueAgingCsv(records); toast.success(tCopy('EXPORT_TOAST'), { id: 'superadmin:billing_revenue_reports:aging-export' }); }} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all">
            <Download size={14} aria-hidden="true" /> <span>{tCopy('BTN_EXPORT_CSV')}</span>
          </button>
        </div>
      </div>

      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>{errorBannerText}</span>
          <button type="button" onClick={() => void refetch()} className="min-h-11 font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">{tCopy('BTN_RETRY_QUERY')}</button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">{tCopy('KPI_MONTHLY')}</div>
          <div className="text-2xl font-extrabold text-success-text font-mono">{fmt(kpis.monthlyCollectionsInr)}</div>
          <div className="text-xs text-text-secondary mt-1 flex items-center gap-1"><TrendingUp size={12} className="text-success-text" aria-hidden="true" /> {tCopy('KPI_MONTHLY_SUB')}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">{tCopy('KPI_ANNUAL')}</div>
          <div className="text-2xl font-extrabold text-primary-text font-mono">{fmt(kpis.annualRevenueInr)}</div>
          <div className="text-xs text-text-secondary mt-1">{tCopy('KPI_ANNUAL_GST', { amount: fmt(kpis.annualGstInr) })}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">{tCopy('KPI_0_30')}</div>
          <div className="text-2xl font-extrabold text-warning-text font-mono">{fmt(kpis.overdue0To30Inr)}</div>
          <div className="text-xs text-text-secondary mt-1">{tCopy('KPI_0_30_COUNT', { count: kpis.overdue0To30Count })}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">{tCopy('KPI_31_PLUS')}</div>
          <div className="text-2xl font-extrabold text-danger-text font-mono">{fmt(kpis.overdue31PlusInr)}</div>
          <div className="text-xs mt-1 flex items-center gap-1 text-danger-text"><ShieldAlert size={12} aria-hidden="true" /> {tCopy('KPI_31_PLUS_COUNT', { count: kpis.overdue31PlusCount })}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl border border-border bg-card shadow-card">
        <select id="revenue-reports-aging-filter" name="revenue-reports-aging-filter" aria-label={tCopy('FILTER_AGING_ARIA')} value={agingFilter} onChange={(e) => { setAgingFilter(e.target.value); setPage(0); }} className="min-h-11 px-3 py-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
          <option value="" className="bg-popover text-text-primary">{tCopy('ALL_AGING')}</option>
          <option value="0-7d" className="bg-popover text-text-primary">0-7d</option>
          <option value="8-30d" className="bg-popover text-text-primary">8-30d</option>
          <option value="31-60d" className="bg-popover text-text-primary">31-60d</option>
          <option value="60+d" className="bg-popover text-text-primary">60+d</option>
        </select>
        <select id="revenue-reports-status-filter" name="revenue-reports-status-filter" aria-label={tCopy('FILTER_STATUS_ARIA')} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} className="min-h-11 px-3 py-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
          <option value="" className="bg-popover text-text-primary">{tCopy('ALL_STATUSES')}</option>
          <option value="Overdue" className="bg-popover text-text-primary">{tCopy('STATUS_OVERDUE')}</option>
          <option value="Failed" className="bg-popover text-text-primary">{tCopy('STATUS_FAILED')}</option>
          <option value="Partially Paid" className="bg-popover text-text-primary">{tCopy('STATUS_PARTIALLY_PAID')}</option>
        </select>
        {hasFilters && (
          <button type="button" onClick={resetFilters} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer" title={tCopy('RESET_FILTERS')} aria-label={tCopy('RESET_FILTERS')}>
            <RotateCcw size={14} />
          </button>
        )}
      </div>

      <SuperadminBillingRevenueReportsSectionBoundary sectionName="dunning-queue" title={tCopy('SECTION_ERROR_TITLE')} message={tCopy('SECTION_ERROR_MESSAGE')} retryLabel={tCopy('BTN_RETRY')}>
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
          <div className="p-4 border-b border-border bg-surface-zebra flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertOctagon size={16} className="text-danger-text shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-bold text-text-primary">{tCopy('QUEUE_TITLE')}</h2>
            </div>
            <span className="text-xs text-text-secondary">{tCopy('QUEUE_COUNT', { count: records.length })}</span>
          </div>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="border-b border-border bg-surface-zebra text-text-secondary uppercase tracking-wider font-semibold text-xs whitespace-nowrap">
                <tr>
                  <th scope="col" className="p-3.5">{tCopy('COL_TENANT')}</th>
                  <th scope="col" className="p-3.5">{tCopy('COL_INVOICE_ID')}</th>
                  <th scope="col" className="p-3.5">{tCopy('COL_OVERDUE_DAYS')}</th>
                  <th scope="col" className="p-3.5 text-right">{tCopy('COL_OUTSTANDING')}</th>
                  <th scope="col" className="p-3.5">{tCopy('COL_CONTACT')}</th>
                  <th scope="col" className="p-3.5 text-right">{tCopy('COL_ACTIONS')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-primary">
                {isLoading ? (
                  <tr><td colSpan={6} className="p-8 text-center text-xs text-text-secondary" role="status">{tCopy('LOADING_ROWS')}</td></tr>
                ) : paginatedRecords.length === 0 ? (
                  <tr><td colSpan={6} className="p-6"><SuperadminBillingRevenueReportsEmptyState title={tCopy('EMPTY_TITLE')} description={tCopy('EMPTY_DESC')} resetLabel={hasFilters ? tCopy('RESET_FILTERS') : undefined} onReset={hasFilters ? resetFilters : undefined} /></td></tr>
                ) : (
                  paginatedRecords.map((r) => {
                    const rowBusy = isApplyingLateFee && applyingInvoiceId === r.invoiceId;
                    return (
                      <tr key={r.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                        <td className="p-3.5 font-bold text-text-primary">{displayValue(r.tenant)}</td>
                        <td className="p-3.5 font-mono text-primary-text">{displayValue(r.invoiceId)}</td>
                        <td className="p-3.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${r.daysOverdue > 30 ? 'border-border bg-danger-bg text-danger-text' : 'border-border bg-warning-bg text-warning-text'}`}>
                            <Clock size={10} aria-hidden="true" /> {tCopy('DAYS_LABEL', { days: r.daysOverdue })}
                          </span>
                        </td>
                        <td className="p-3.5 text-right font-mono font-bold text-danger-text">{fmt(r.amount)}</td>
                        <td className="p-3.5">
                          <div className="text-text-primary font-medium">{displayValue(r.contact)}</div>
                          <div className="text-xs text-text-secondary font-mono">{maskSensitivePhone(r.phone)}</div>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                            <button type="button" onClick={() => handleSendReminder(r.tenant, r.invoiceId, r.amount, r.phone)} className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-colors">
                              <Send size={12} aria-hidden="true" /> {tCopy('BTN_REMIND')}
                            </button>
                            <button type="button" disabled={rowBusy} onClick={() => void handleApplyLateFee(r.tenant, r.invoiceId)} className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-lg border border-border bg-warning-bg text-warning-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-colors disabled:opacity-50">
                              {rowBusy ? tCopy('BTN_APPLYING') : tCopy('BTN_LATE_FEE', { fee: lateFeeLabel })}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <SuperadminBillingRevenueReportsPagination page={safePage} pageSize={pageSize} totalItems={records.length} onPageChange={setPage} onPageSizeChange={setPageSize} showingLabel={showingLabel} perPageLabel={tCopy('PAGINATION_PER_PAGE')} prevLabel={tCopy('PAGINATION_PREV')} nextLabel={tCopy('PAGINATION_NEXT')} />
        </div>
      </SuperadminBillingRevenueReportsSectionBoundary>
    </div>
  );
}
