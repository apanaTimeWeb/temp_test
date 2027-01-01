'use client';

// RESPONSIBILITY: Main interactive ledger screen for billing_transactions (zero cross-imports, DTO-backed filters, 300ms debounced search, EN/HI i18n).
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import {
  AlertTriangle, ArrowUpRight, BarChart3, CheckCircle2, CreditCard,
  Download, Receipt, RefreshCw, RotateCcw, Search,
} from 'lucide-react';
import type { BillingTransactionsFilterParams } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api';
import { SuperadminBillingTransactionsPagination } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/components/SuperadminBillingTransactionsPagination';
import SuperadminBillingTransactionsEmptyState from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/components/SuperadminBillingTransactionsEmptyState';
import SuperadminBillingTransactionsSectionBoundary from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/components/SuperadminBillingTransactionsSectionBoundary';
import { useSuperadminBillingTransactionsData } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/hooks/useSuperadminBillingTransactionsData';
import { SUPERADMIN_BILLING_TRANSACTIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/config/superadmin_billing_transactions.url_config';
import { downloadSuperadminTransactionsCsv } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsExportUtils';
import {
  BillingTransactionsRequestError,
  formatBillingTransactionsErrorTag,
} from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsError';
import { displayValue, FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsFormatters';

const METHOD_MAP: Record<string, BillingTransactionsFilterParams['method']> = {
  upi: 'UPI', card: 'Card', netbanking: 'Netbanking', 'direct transfer': 'Direct Transfer',
};
const GATEWAY_MAP: Record<string, BillingTransactionsFilterParams['gateway']> = {
  Razorpay: 'Razorpay', Stripe: 'Stripe', Cashfree: 'Cashfree', 'Dynamic UPI QR': 'Dynamic UPI QR',
};
const STATUS_MAP: Record<string, BillingTransactionsFilterParams['status']> = {
  success: 'Success', pending: 'Pending', failed: 'Failed', refunded: 'Refunded',
};

export default function SuperadminBillingTransactionsLedger() {
  const tCopy = useTranslations('SUPERADMIN_BILLING_TRANSACTIONS');
  const locale = useLocale();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [gatewayFilter, setGatewayFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const apiFilters = useMemo<BillingTransactionsFilterParams>(() => ({
    ...(METHOD_MAP[methodFilter] ? { method: METHOD_MAP[methodFilter] } : {}),
    ...(STATUS_MAP[statusFilter] ? { status: STATUS_MAP[statusFilter] } : {}),
    ...(GATEWAY_MAP[gatewayFilter] ? { gateway: GATEWAY_MAP[gatewayFilter] } : {}),
  }), [methodFilter, statusFilter, gatewayFilter]);

  const { transactions, isLoading, isFetching, isError, error, refetch } = useSuperadminBillingTransactionsData(apiFilters);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return transactions.filter((txn) => {
      if (methodFilter !== 'all' && txn.method.toLowerCase() !== methodFilter.toLowerCase()) return false;
      if (gatewayFilter !== 'all' && txn.gateway.toLowerCase() !== gatewayFilter.toLowerCase()) return false;
      if (statusFilter !== 'all' && txn.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
      return !q || txn.id.toLowerCase().includes(q) || txn.invoiceId.toLowerCase().includes(q) || txn.tenant.toLowerCase().includes(q) || txn.utr.toLowerCase().includes(q);
    });
  }, [transactions, debouncedSearch, methodFilter, gatewayFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / Math.max(1, pageSize)));
  const safePage = Math.min(page, totalPages - 1);

  const paginatedTransactions = useMemo(
    () => filtered.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [filtered, safePage, pageSize],
  );

  const statusLabelMap: Record<string, string> = {
    Success: tCopy('STATUS_SUCCESS'),
    Pending: tCopy('STATUS_PENDING'),
    Failed: tCopy('STATUS_FAILED'),
    Refunded: tCopy('STATUS_REFUNDED'),
  };

  const resolveLoadErrorText = (err: unknown): string => {
    if (err instanceof BillingTransactionsRequestError) {
      if (err.statusCode === 401) return `${tCopy('LOAD_ERROR_401')}${formatBillingTransactionsErrorTag(err)}`;
      if (err.statusCode === 403) return `${tCopy('LOAD_ERROR_403')}${formatBillingTransactionsErrorTag(err)}`;
      if (err.statusCode === 404) return `${tCopy('LOAD_ERROR_404')}${formatBillingTransactionsErrorTag(err)}`;
      if (err.statusCode === 408 || err.statusCode === 504) return `${tCopy('LOAD_ERROR_TIMEOUT')}${formatBillingTransactionsErrorTag(err)}`;
    }
    return `${tCopy('LOAD_ERROR')}${formatBillingTransactionsErrorTag(err)}`;
  };

  const fmt = (inr: number) => FormatCurrency(Math.round((Number.isFinite(inr) ? inr : 0) * 100), 'INR', locale);
  const resetFilters = () => {
    setSearchQuery(''); setDebouncedSearch(''); setMethodFilter('all');
    setGatewayFilter('all'); setStatusFilter('all'); setPage(0);
  };

  const handleRetry = (txnId: string) => {
    toast.promise(refetch(), {
      id: `superadmin:billing_transactions:txn-retry:${txnId}`,
      loading: tCopy('RETRY_LOADING', { id: txnId }),
      success: tCopy('RETRY_SUCCESS', { id: txnId }),
      error: tCopy('RETRY_ERROR'),
    });
  };

  const hasFilters = Boolean(searchQuery || methodFilter !== 'all' || gatewayFilter !== 'all' || statusFilter !== 'all');
  const startIdx = filtered.length === 0 ? 0 : safePage * pageSize + 1;
  const endIdx = Math.min((safePage + 1) * pageSize, filtered.length);
  const showingLabel = filtered.length === 0
    ? tCopy('PAGINATION_ZERO')
    : tCopy('PAGINATION_SHOWING', { start: startIdx, end: endIdx, total: filtered.length });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto text-xs font-semibold">
        <Link href={SUPERADMIN_BILLING_TRANSACTIONS_ROUTES.invoices} className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <Receipt size={14} aria-hidden="true" /> <span>{tCopy('NAV_INVOICES')}</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_TRANSACTIONS_ROUTES.root} className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-on-primary shadow-card whitespace-nowrap">
          <CreditCard size={14} aria-hidden="true" /> <span>{tCopy('NAV_TRANSACTIONS')}</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_TRANSACTIONS_ROUTES.revenueReports} className="inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <BarChart3 size={14} aria-hidden="true" /> <span>{tCopy('NAV_REVENUE')}</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card shadow-card">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CreditCard className="text-primary-text" size={20} aria-hidden="true" />
            <h1 className="text-lg font-bold text-text-primary tracking-tight">{tCopy('TITLE')}</h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" /> {tCopy('BADGE_LIVE')}
            </span>
          </div>
          <p className="text-xs text-text-secondary">{tCopy('SUBTITLE')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button type="button" onClick={() => void refetch().catch((err) => { logger.warn('Failed to refresh billing transactions', { error: err instanceof Error ? err.message : String(err) }); toast.error(tCopy('LOAD_ERROR'), { id: 'superadmin:billing_transactions:refresh-error' }); })} disabled={isLoading || isFetching} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all">
            <RefreshCw size={13} className={isLoading || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} aria-hidden="true" />
            <span>{tCopy('BTN_REFRESH')}</span>
          </button>
          <button type="button" disabled={filtered.length === 0} onClick={() => { downloadSuperadminTransactionsCsv(filtered); toast.success(tCopy('EXPORT_TOAST'), { id: 'superadmin:billing_transactions:txn-export' }); }} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold motion-safe:transition-all cursor-pointer">
            <Download size={14} aria-hidden="true" /> <span>{tCopy('BTN_EXPORT_CSV')}</span>
          </button>
        </div>
      </div>

      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>{resolveLoadErrorText(error)}</span>
          <button type="button" onClick={() => void refetch().catch((err) => { logger.warn('Failed to retry billing transactions', { error: err instanceof Error ? err.message : String(err) }); toast.error(tCopy('LOAD_ERROR'), { id: 'superadmin:billing_transactions:retry-error' }); })} className="inline-flex min-h-11 items-center font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">
            {tCopy('BTN_RETRY_QUERY')}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl border border-border bg-card shadow-card">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input id="billing-transactions-search" name="billingTransactionsSearch" maxLength={100} type="search" aria-label={tCopy('SEARCH_PLACEHOLDER')} placeholder={tCopy('SEARCH_PLACEHOLDER')} value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }} className="min-h-11 w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
        </div>
        <select id="billing-transactions-method" name="billingTransactionsMethod" aria-label={tCopy('FILTER_METHOD_ARIA')} value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(0); }} className="min-h-11 px-3 py-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
          <option value="all" className="bg-popover text-text-primary">{tCopy('ALL_METHODS')}</option>
          <option value="upi" className="bg-popover text-text-primary">UPI</option>
          <option value="card" className="bg-popover text-text-primary">{tCopy('METHOD_CARDS')}</option>
          <option value="netbanking" className="bg-popover text-text-primary">{tCopy('METHOD_NETBANKING')}</option>
          <option value="direct transfer" className="bg-popover text-text-primary">{tCopy('METHOD_DIRECT_TRANSFER')}</option>
        </select>
        <select id="billing-transactions-gateway" name="billingTransactionsGateway" aria-label={tCopy('FILTER_GATEWAY_ARIA')} value={gatewayFilter} onChange={(e) => { setGatewayFilter(e.target.value); setPage(0); }} className="min-h-11 px-3 py-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
          <option value="all" className="bg-popover text-text-primary">{tCopy('ALL_GATEWAYS')}</option>
          <option value="Razorpay" className="bg-popover text-text-primary">Razorpay</option>
          <option value="Stripe" className="bg-popover text-text-primary">Stripe</option>
          <option value="Cashfree" className="bg-popover text-text-primary">Cashfree</option>
          <option value="Dynamic UPI QR" className="bg-popover text-text-primary">Dynamic UPI QR</option>
        </select>
        <select id="billing-transactions-status" name="billingTransactionsStatus" aria-label={tCopy('FILTER_STATUS_ARIA')} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} className="min-h-11 px-3 py-2 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
          <option value="all" className="bg-popover text-text-primary">{tCopy('ALL_STATUSES')}</option>
          <option value="success" className="bg-popover text-text-primary">{tCopy('STATUS_SUCCESS')}</option>
          <option value="pending" className="bg-popover text-text-primary">{tCopy('STATUS_PENDING')}</option>
          <option value="failed" className="bg-popover text-text-primary">{tCopy('STATUS_FAILED')}</option>
          <option value="refunded" className="bg-popover text-text-primary">{tCopy('STATUS_REFUNDED')}</option>
        </select>
        {hasFilters && (
          <button type="button" onClick={resetFilters} className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer" title={tCopy('RESET_FILTERS')} aria-label={tCopy('RESET_FILTERS')}>
            <RotateCcw size={14} />
          </button>
        )}
      </div>

      <SuperadminBillingTransactionsSectionBoundary sectionName="ledger" title={tCopy('SECTION_ERROR_TITLE')} message={tCopy('SECTION_ERROR_MESSAGE')} retryLabel={tCopy('BTN_RETRY')}>
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="border-b border-border bg-surface-zebra text-text-secondary uppercase tracking-wider font-semibold text-xs whitespace-nowrap">
                <tr>
                  <th scope="col" className="p-3.5">{tCopy('COL_TXN_ID')}</th>
                  <th scope="col" className="p-3.5">{tCopy('COL_TENANT')}</th>
                  <th scope="col" className="p-3.5">{tCopy('COL_INVOICE_ID')}</th>
                  <th scope="col" className="p-3.5">{tCopy('COL_METHOD_GATEWAY')}</th>
                  <th scope="col" className="p-3.5">{tCopy('COL_UTR')}</th>
                  <th scope="col" className="p-3.5 text-right">{tCopy('COL_GROSS')}</th>
                  <th scope="col" className="p-3.5 text-right">{tCopy('COL_FEE')}</th>
                  <th scope="col" className="p-3.5 text-right">{tCopy('COL_NET')}</th>
                  <th scope="col" className="p-3.5 text-center">{tCopy('COL_STATUS')}</th>
                  <th scope="col" className="p-3.5 text-right">{tCopy('COL_ACTION')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-primary">
                {isLoading ? (
                  <tr><td colSpan={10} className="p-8 text-center text-text-secondary" role="status">{tCopy('LOADING_ROWS')}</td></tr>
                ) : paginatedTransactions.length === 0 ? (
                  <tr><td colSpan={10} className="p-6"><SuperadminBillingTransactionsEmptyState title={tCopy('EMPTY_TITLE')} description={tCopy('EMPTY_DESC')} resetLabel={hasFilters ? tCopy('RESET_FILTERS') : undefined} onReset={hasFilters ? resetFilters : undefined} /></td></tr>
                ) : (
                  paginatedTransactions.map((txn) => (
                    <tr key={`${txn.id}-${txn.invoiceId}`} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="p-3.5 font-mono font-bold text-primary-text">{displayValue(txn.id)}<div className="text-xs text-text-secondary font-sans font-normal">{displayValue(txn.date)}</div></td>
                      <td className="p-3.5 font-semibold text-text-primary">{displayValue(txn.tenant)}</td>
                      <td className="p-3.5 font-mono text-text-secondary">{displayValue(txn.invoiceId)}</td>
                      <td className="p-3.5"><span className="font-medium text-text-primary">{displayValue(txn.method)}</span><span className="text-xs text-text-secondary block">{displayValue(txn.gateway)}</span></td>
                      <td className="p-3.5 font-mono text-text-secondary text-xs">{displayValue(txn.utr)}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-text-primary">{fmt(txn.amount)}</td>
                      <td className="p-3.5 text-right font-mono text-text-secondary">{fmt(txn.fee)}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-success-text">{fmt(txn.netAmount)}</td>
                      <td className="p-3.5 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${txn.status === 'Success' ? 'border-border bg-success-bg text-success-text' : txn.status === 'Failed' ? 'border-border bg-danger-bg text-danger-text' : txn.status === 'Refunded' ? 'border-border bg-purple-bg text-purple-text' : 'border-border bg-warning-bg text-warning-text'}`}>
                          {txn.status === 'Success' ? <CheckCircle2 size={10} aria-hidden="true" /> : <AlertTriangle size={10} aria-hidden="true" />}
                          <span>{displayValue(statusLabelMap[txn.status] ?? txn.status)}</span>
                        </span>
                        {txn.failureReason ? (
                          <div className="mt-1 max-w-40 mx-auto truncate text-xs text-danger-text" title={txn.failureReason}>{txn.failureReason}</div>
                        ) : null}
                      </td>
                      <td className="p-3.5 text-right">
                        {txn.status === 'Failed' ? (
                          <button type="button" onClick={() => handleRetry(txn.id)} className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-danger-bg text-danger-text hover:opacity-90 text-xs font-semibold cursor-pointer">
                            <RefreshCw size={11} aria-hidden="true" /> {tCopy('BTN_RETRY')}
                          </button>
                        ) : (
                          <button type="button" onClick={() => toast.info(tCopy('AUDIT_INFO', { id: txn.id, gateway: displayValue(txn.gateway), utr: displayValue(txn.utr) }), { id: `superadmin:billing_transactions:txn-info:${txn.id}` })} className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-lg hover:bg-surface-hover text-primary-text cursor-pointer" aria-label={tCopy('AUDIT_ARIA', { id: txn.id })}>
                            <ArrowUpRight size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <SuperadminBillingTransactionsPagination page={safePage} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={setPageSize} showingLabel={showingLabel} perPageLabel={tCopy('PAGINATION_PER_PAGE')} prevLabel={tCopy('PAGINATION_PREV')} nextLabel={tCopy('PAGINATION_NEXT')} />
        </div>
      </SuperadminBillingTransactionsSectionBoundary>
    </div>
  );
}
