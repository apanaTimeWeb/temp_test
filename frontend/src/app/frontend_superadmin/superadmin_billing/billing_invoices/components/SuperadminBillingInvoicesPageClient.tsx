'use client';

// RESPONSIBILITY: Main interactive orchestrator for billing_invoices with server-side pagination/filters, Mark Paid & Auto-Invoice modals, section error boundaries, and retry-safe idempotency.
// FLOW: page.tsx -> SuperadminBillingInvoicesPageClient -> useSuperadminBillingInvoices -> modals/table/exports
import { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Plus, ShieldAlert, Receipt, RefreshCw, CreditCard, BarChart3, Zap, ShieldCheck } from 'lucide-react';
import { SUPERADMIN_BILLING_INVOICES_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';
import { useSuperadminBillingInvoices } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoices';
import { downloadSuperadminInvoicesCsv, downloadSuperadminInvoicesExcel } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesExportUtils';
import { printSuperadminInvoicesRoster } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesPrintUtils';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import SuperadminBillingInvoicesSemanticTable from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesSemanticTable';
import SuperadminBillingInvoicesListSkeleton from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesListSkeleton';
import SuperadminBillingInvoicesKpiCards from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesKpiCards';
import SuperadminBillingInvoicesFilterBar from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesFilterBar';
import SuperadminBillingCreateInvoiceModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceModal';
import SuperadminBillingInvoiceDetailModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoiceDetailModal';
import SuperadminPaymentFailureRulesModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminPaymentFailureRulesModal';
import SuperadminBillingCreditNoteModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreditNoteModal';
import SuperadminBillingInvoicesMarkPaidModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesMarkPaidModal';
import SuperadminBillingInvoicesAutoGenerateModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesAutoGenerateModal';
import { BillingInvoicesRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';
import SuperadminBillingInvoicesSectionBoundary from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesSectionBoundary';
import { useSuperadminBillingInvoicesColumns } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesTableColumns';

export default function SuperadminBillingInvoicesPageClient({ initialFilter }: { initialFilter?: string } = {}) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter === 'outstanding' ? 'Overdue' : 'all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedInvoice, setSelectedInvoice] = useState<SuperadminBillingInvoiceSample | null>(null);
  const [creditNoteInvoice, setCreditNoteInvoice] = useState<SuperadminBillingInvoiceSample | null>(null);
  const [markPaidInvoice, setMarkPaidInvoice] = useState<SuperadminBillingInvoiceSample | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isAutoGenOpen, setIsAutoGenOpen] = useState(false);
  const [isFailureRulesOpen, setIsFailureRulesOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => { setDebouncedSearch(searchQuery); setPage(1); }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const {
    invoices, total, summary, isLoading, isFetching, isError, error, refetch,
    handleCreateInvoice, handleMarkPaid, handleRunAutoGenerate, handleIssueCreditNote,
    resetCreateIntent, resetMarkPaidIntent, resetAutoGenerateIntent, resetCreditNoteIntent,
    isCreating, isMarkingPaid, isAutoGenerating, isIssuingCreditNote,
  } = useSuperadminBillingInvoices({ search: debouncedSearch, status: statusFilter, method: methodFilter, page, limit: pageSize });

  const errorBannerText = useMemo(() => {
    const status = error instanceof BillingInvoicesRequestError ? error.statusCode : 0;
    if (status === 401) return tCopy('INVOICES.LOAD_ERROR_401');
    if (status === 403) return tCopy('INVOICES.LOAD_ERROR_403');
    if (status === 404) return tCopy('INVOICES.LOAD_ERROR_404');
    if (status === 408 || status === 504) return tCopy('INVOICES.LOAD_ERROR_TIMEOUT');
    return tCopy('INVOICES.LOAD_ERROR');
  }, [error, tCopy]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  const showToast = useCallback((msg: string) => { toast.message(msg, { id: 'superadmin:superadmin_billing:feedback' }); }, []);
  const handleOpenDetail = useCallback((inv: SuperadminBillingInvoiceSample) => { setSelectedInvoice(inv); setIsDetailOpen(true); }, []);
  const handleOpenCreate = useCallback(() => { resetCreateIntent(); setIsCreateOpen(true); }, [resetCreateIntent]);
  const handleOpenCreditNote = useCallback((inv: SuperadminBillingInvoiceSample) => { resetCreditNoteIntent(); setCreditNoteInvoice(inv); }, [resetCreditNoteIntent]);
  const handleOpenMarkPaid = useCallback((inv: SuperadminBillingInvoiceSample) => { resetMarkPaidIntent(); setMarkPaidInvoice(inv); }, [resetMarkPaidIntent]);
  const handleOpenAutoGen = useCallback(() => { resetAutoGenerateIntent(); setIsAutoGenOpen(true); }, [resetAutoGenerateIntent]);
  const handleStatusChange = useCallback((next: string) => { setStatusFilter(next); setPage(1); }, []);
  const handleMethodChange = useCallback((next: string) => { setMethodFilter(next); setPage(1); }, []);

  const colDefs = useSuperadminBillingInvoicesColumns({
    handleOpenDetail, showToast, setCreditNoteInvoice: handleOpenCreditNote, onMarkPaid: handleOpenMarkPaid, tCopy, locale,
  });

  const currentYear = new Date().getFullYear();
  const nextInvoiceSequence = useMemo(() => {
    const pattern = new RegExp(`^INV-${currentYear}-(\\d+)$`);
    const maxSeq = invoices.reduce((acc, inv) => {
      const m = pattern.exec(inv.invoiceNumber || inv.id);
      return Math.max(acc, m ? Number(m[1]) : 0);
    }, summary?.totalInvoices ?? 0);
    return maxSeq + 1;
  }, [invoices, currentYear, summary?.totalInvoices]);

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, total);

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
                <Receipt size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">{tCopy('INVOICES.PAGE_TITLE')}</h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" /> {tCopy('INVOICES.PAGE_BADGE_GST')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{tCopy('INVOICES.PAGE_SUBTITLE')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void refetch()} disabled={isLoading || isFetching} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 motion-safe:transition-all" title={tCopy('INVOICES.REFRESH_TITLE')}>
              <RefreshCw size={14} className={isLoading || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} aria-hidden="true" /><span>{tCopy('INVOICES.BTN_REFRESH')}</span>
            </button>
            <button type="button" onClick={handleOpenAutoGen} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-all" data-testid="superadmin_billing_invoices-open-auto-gen">
              <Zap size={14} aria-hidden="true" /><span>{tCopy('INVOICES.BTN_AUTO_INVOICE')}</span>
            </button>
            <button type="button" onClick={handleOpenCreate} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card cursor-pointer motion-safe:transition-all">
              <Plus size={14} aria-hidden="true" /><span>{tCopy('INVOICES.BTN_CREATE_INVOICE')}</span>
            </button>
            <button type="button" onClick={() => setIsFailureRulesOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-warning-bg text-warning-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-all">
              <ShieldAlert size={14} aria-hidden="true" /><span>{tCopy('INVOICES.BTN_FAILURE_RULES')}</span>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-border overflow-x-auto pb-1 text-xs font-semibold">
          <Link href={SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.PAGE} className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-on-primary shadow-card whitespace-nowrap"><Receipt size={14} aria-hidden="true" /><span>{tCopy('INVOICES.NAV_TAB_INVOICES')}</span></Link>
          <Link href={SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.TRANSACTIONS} className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors"><CreditCard size={14} aria-hidden="true" /><span>{tCopy('INVOICES.NAV_TAB_TRANSACTIONS')}</span></Link>
          <Link href={SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.REVENUE_REPORTS} className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors"><BarChart3 size={14} aria-hidden="true" /><span>{tCopy('INVOICES.NAV_TAB_REVENUE')}</span></Link>
        </div>
      </div>

      <div className="flex items-start sm:items-center gap-2 rounded-xl border border-border bg-info-bg px-3.5 py-2.5 text-xs font-medium text-info-text">
        <ShieldCheck className="h-4 w-4 text-info-text shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <span>{tCopy('INVOICES.BANNER_COST_PROTECTION')}</span>
      </div>

      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>{errorBannerText}</span>
          <button type="button" onClick={() => void refetch()} className="min-h-11 font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">{tCopy('COPY.RETRY_MODULE_ROUTE')}</button>
        </div>
      )}

      {isLoading ? (
        <SuperadminBillingInvoicesListSkeleton />
      ) : (
        <div className="space-y-6">
          <SuperadminBillingInvoicesSectionBoundary sectionName="kpis" title={tCopy('COPY.MODULE_ROUTE_ERROR_TITLE')} message={tCopy('COPY.MODULE_ROUTE_ERROR_MESSAGE')} retryLabel={tCopy('COPY.RETRY_MODULE_ROUTE')}>
            <SuperadminBillingInvoicesKpiCards invoices={invoices} summary={summary} activeStatusFilter={statusFilter} onFilterStatus={handleStatusChange} />
          </SuperadminBillingInvoicesSectionBoundary>
          <SuperadminBillingInvoicesFilterBar
            searchQuery={searchQuery} setSearchQuery={setSearchQuery}
            statusFilter={statusFilter} setStatusFilter={handleStatusChange}
            methodFilter={methodFilter} setMethodFilter={handleMethodChange}
            onReset={() => { setSearchQuery(''); setDebouncedSearch(''); setStatusFilter('all'); setMethodFilter('all'); setPage(1); }}
            onExportCsv={() => { downloadSuperadminInvoicesCsv(invoices); showToast(tCopy('INVOICES.TOAST_EXPORT_CSV_COUNT', { exported: invoices.length, total })); }}
            onExportExcel={() => { downloadSuperadminInvoicesExcel(invoices); showToast(tCopy('INVOICES.TOAST_EXPORT_EXCEL_COUNT', { exported: invoices.length, total })); }}
            onPrint={() => printSuperadminInvoicesRoster(invoices)}
            filteredCount={invoices.length}
            totalCount={total}
          />
          <SuperadminBillingInvoicesSectionBoundary sectionName="table" title={tCopy('COPY.MODULE_ROUTE_ERROR_TITLE')} message={tCopy('COPY.MODULE_ROUTE_ERROR_MESSAGE')} retryLabel={tCopy('COPY.RETRY_MODULE_ROUTE')}>
            <SuperadminBillingInvoicesSemanticTable rowData={invoices} columnDefs={colDefs} pagination={false} hideFilter />
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs text-text-secondary">
              <div className="flex flex-wrap items-center gap-3">
                <span>{total === 0 ? tCopy('COPY.TABLE_ROWS_ZERO') : tCopy('COPY.TABLE_ROWS_RANGE', { start: rangeStart, end: rangeEnd, total })}</span>
                <label className="inline-flex items-center gap-1.5">
                  <span>{tCopy('INVOICES.PAGINATION_ROWS_LABEL')}</span>
                  <select id="billing-invoices-page-size" name="billing-invoices-page-size" aria-label={tCopy('INVOICES.PAGINATION_ROWS_LABEL')} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="min-h-11 rounded-xl border border-border bg-input px-2.5 text-text-primary cursor-pointer focus:outline-none focus:ring-2 focus:ring-focus-ring">
                    {[10, 20, 50, 100].map((size) => <option key={size} value={size} className="bg-popover text-text-primary">{size}</option>)}
                  </select>
                </label>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1 || isFetching} onClick={() => setPage((p) => Math.max(1, p - 1))} className="min-h-11 px-4 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">{tCopy('COPY.TABLE_PREVIOUS')}</button>
                <span className="font-mono text-text-primary px-2">{tCopy('INVOICES.PAGINATION_PAGE_OF', { page, totalPages })}</span>
                <button type="button" disabled={page >= totalPages || isFetching} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="min-h-11 px-4 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">{tCopy('COPY.TABLE_NEXT')}</button>
              </div>
            </div>
          </SuperadminBillingInvoicesSectionBoundary>
        </div>
      )}

      <SuperadminBillingCreateInvoiceModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onCreate={handleCreateInvoice} isSubmitting={isCreating} nextInvoiceSequence={nextInvoiceSequence} />
      <SuperadminBillingInvoiceDetailModal invoice={selectedInvoice} isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} onMarkPaid={handleOpenMarkPaid} />
      <SuperadminBillingInvoicesAutoGenerateModal isOpen={isAutoGenOpen} onClose={() => setIsAutoGenOpen(false)} onRun={handleRunAutoGenerate} isSubmitting={isAutoGenerating} />
      <SuperadminPaymentFailureRulesModal isOpen={isFailureRulesOpen} onClose={() => setIsFailureRulesOpen(false)} />
      {markPaidInvoice && (
        <SuperadminBillingInvoicesMarkPaidModal invoice={markPaidInvoice} onClose={() => setMarkPaidInvoice(null)} onConfirmPaid={handleMarkPaid} isSubmitting={isMarkingPaid} />
      )}
      {creditNoteInvoice && (
        <SuperadminBillingCreditNoteModal
          invoice={creditNoteInvoice} onClose={() => setCreditNoteInvoice(null)} isSubmitting={isIssuingCreditNote}
          onCreditNoteIssued={(cnId, amt, rsn) => handleIssueCreditNote({ invoiceId: creditNoteInvoice.backendId ?? creditNoteInvoice.id, cnId, amount: amt, reason: rsn, expectedRevision: creditNoteInvoice.revision })}
        />
      )}
    </div>
  );
}
