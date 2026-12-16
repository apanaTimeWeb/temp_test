'use client';

import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import { useSuperadminBillingTransactionsData } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/hooks/useSuperadminBillingTransactionsData';
import { SUPERADMIN_BILLING_TRANSACTIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/config/superadmin_billing_transactions.url_config';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Download,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

export default function SuperadminBillingTransactionsLedger() {
  const { transactions, isLoading, isFetching, isError, error, refetch } = useSuperadminBillingTransactionsData();
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (methodFilter !== 'all' && t.method.toLowerCase() !== methodFilter.toLowerCase()) return false;
      if (statusFilter !== 'all' && t.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
      const q = searchQuery.trim().toLowerCase();
      return !q || t.id.toLowerCase().includes(q) || t.invoiceId.toLowerCase().includes(q) || t.tenant.toLowerCase().includes(q) || t.utr.toLowerCase().includes(q);
    });
  }, [transactions, searchQuery, methodFilter, statusFilter]);

  const paginatedTransactions = useMemo(
    () => filtered.slice(page * pageSize, (page + 1) * pageSize),
    [filtered, page, pageSize],
  );

  const handleRetry = (txnId: string) => {
    toast.promise(refetch(), {
      id: `superadmin:billing_transactions:txn-retry:${txnId}`,
      loading: `Re-querying transactions ledger for ${txnId}...`,
      success: `Transactions ledger refreshed for ${txnId}.`,
      error: 'Failed to refresh transactions ledger from backend.',
    });
  };

  const handleExportCsv = () => {
    const esc = (v: unknown) => `"${(/^[=+\-@\t\r]/.test(String(v ?? '')) ? `'${String(v ?? '')}` : String(v ?? '')).replace(/"/g, '""')}"`;
    const lines = [
      ['Transaction ID', 'Invoice ID', 'Tenant', 'Date', 'Gross (INR)', 'Fee', 'Net (INR)', 'Method', 'Gateway', 'UTR', 'Status'].map(esc).join(','),
      ...filtered.map((t) => [t.id, t.invoiceId, t.tenant, t.date, t.amount, t.fee, t.netAmount, t.method, t.gateway, t.utr, t.status].map(esc).join(',')),
    ];
    const blob = new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'superadmin_payment_transactions_ledger.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Transactions ledger exported to CSV', { id: 'superadmin:billing_transactions:txn-export' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto text-xs font-semibold">
        <Link href={SUPERADMIN_BILLING_TRANSACTIONS_ROUTES.invoices} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <Receipt size={14} /> <span>Tax Invoices & Billing</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_TRANSACTIONS_ROUTES.root} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-on-primary shadow-card whitespace-nowrap">
          <CreditCard size={14} /> <span>Transactions & Ledger</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_TRANSACTIONS_ROUTES.revenueReports} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <BarChart3 size={14} /> <span>Outstanding & Revenue</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card shadow-card">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CreditCard className="text-primary-text" size={20} />
            <h1 className="text-lg font-bold text-text-primary tracking-tight">Real-Time Transactions & Payment History</h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" /> Live Webhook Stream
            </span>
          </div>
          <p className="text-xs text-text-secondary">
            Audit-logged ledger of subscription collections, UPI intent receipts, card transactions, and gateway settlement payouts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => void refetch().catch(() => {})}
            disabled={isLoading || isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all"
            title="Refresh transactions ledger"
          >
            <RefreshCw size={13} className={isLoading || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer">
            <Download size={14} /> Export Ledger CSV
          </button>
        </div>
      </div>

      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>Failed to load transactions ledger: {error instanceof Error ? error.message : 'Server error'}</span>
          <button type="button" onClick={() => void refetch()} className="font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">
            Retry Query
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl border border-border bg-card shadow-card">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input maxLength={100} type="search" placeholder="Search by Transaction ID, Invoice ID, Tenant, UTR..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }} className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus" />
        </div>
        <select aria-label="Filter by payment method" value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(0); }} className="px-3 py-1.5 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer">
          <option value="all" className="bg-popover text-text-primary">All Methods</option>
          <option value="upi" className="bg-popover text-text-primary">UPI</option>
          <option value="card" className="bg-popover text-text-primary">Cards</option>
          <option value="netbanking" className="bg-popover text-text-primary">Net Banking</option>
          <option value="direct transfer" className="bg-popover text-text-primary">Direct Transfer</option>
        </select>
        <select aria-label="Filter by transaction status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} className="px-3 py-1.5 rounded-lg border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer">
          <option value="all" className="bg-popover text-text-primary">All Statuses</option>
          <option value="success" className="bg-popover text-text-primary">Success</option>
          <option value="pending" className="bg-popover text-text-primary">Pending</option>
          <option value="failed" className="bg-popover text-text-primary">Failed</option>
          <option value="refunded" className="bg-popover text-text-primary">Refunded</option>
        </select>
        {(searchQuery || methodFilter !== 'all' || statusFilter !== 'all') && (
          <button type="button" onClick={() => { setSearchQuery(''); setMethodFilter('all'); setStatusFilter('all'); setPage(0); }} className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer" title="Reset filters" aria-label="Reset filters">
            <RotateCcw size={14} />
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="border-b border-border bg-surface-zebra text-text-secondary uppercase tracking-wider font-semibold text-xs whitespace-nowrap">
              <tr>
                <th className="p-3.5">Transaction ID</th>
                <th className="p-3.5">Tenant Library</th>
                <th className="p-3.5">Invoice ID</th>
                <th className="p-3.5">Method & Gateway</th>
                <th className="p-3.5">UTR / Reference</th>
                <th className="p-3.5 text-right">Gross Amount</th>
                <th className="p-3.5 text-right">Gateway Fee</th>
                <th className="p-3.5 text-right">Net Settled</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-text-primary">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-text-secondary">
                    Loading live transactions ledger from database...
                  </td>
                </tr>
              ) : (
                <>
                  {paginatedTransactions.map((t) => (
                    <tr key={t.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="p-3.5 font-mono font-bold text-primary-text">
                        {t.id || '—'}
                        <div className="text-xs text-text-secondary font-sans font-normal">{t.date || '—'}</div>
                      </td>
                      <td className="p-3.5 font-semibold text-text-primary">{t.tenant || '—'}</td>
                      <td className="p-3.5 font-mono text-text-secondary">{t.invoiceId || '—'}</td>
                      <td className="p-3.5">
                        <span className="font-medium text-text-primary">{t.method || '—'}</span>
                        <span className="text-xs text-text-secondary block">{t.gateway || '—'}</span>
                      </td>
                      <td className="p-3.5 font-mono text-text-secondary text-xs">{t.utr || '—'}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-text-primary">₹{t.amount.toLocaleString('en-IN')}</td>
                      <td className="p-3.5 text-right font-mono text-text-secondary">₹{t.fee.toLocaleString('en-IN')}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-success-text">₹{t.netAmount.toLocaleString('en-IN')}</td>
                      <td className="p-3.5 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${t.status === 'Success' ? 'border-border bg-success-bg text-success-text' : t.status === 'Failed' ? 'border-border bg-danger-bg text-danger-text' : 'border-border bg-warning-bg text-warning-text'}`}>
                          {t.status === 'Success' ? <CheckCircle2 size={10} /> : <AlertTriangle size={10} />}
                          <span>{t.status || '—'}</span>
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {t.status === 'Failed' ? (
                          <button type="button" onClick={() => handleRetry(t.id)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-danger-bg text-danger-text hover:opacity-90 text-xs font-semibold cursor-pointer" title="Retry Gateway Sync">
                            <RefreshCw size={11} /> Retry
                          </button>
                        ) : (
                          <button type="button" onClick={() => toast.info(`Transaction ${t.id} settled via ${t.gateway}. Reference: ${t.utr}`, { id: `superadmin:billing_transactions:txn-info:${t.id}` })} className="p-1 rounded-lg hover:bg-surface-hover text-primary-text cursor-pointer" title="View Audit Details" aria-label={`View audit details for ${t.id}`}>
                            <ArrowUpRight size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-text-secondary">
                        No transactions match the selected criteria.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
        <SuperadminTablePagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} onPageSizeChange={setPageSize} itemLabel="transactions" />
      </div>
    </div>
  );
}
