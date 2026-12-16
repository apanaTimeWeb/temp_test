'use client';

import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/config/superadmin_billing_revenue_reports.url_config';
import { useSuperadminBillingRevenueReportsData } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/hooks/useSuperadminBillingRevenueReportsData';
import {
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  Clock,
  CreditCard,
  Download,
  Receipt,
  RefreshCw,
  Send,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

export default function SuperadminBillingOutstandingRevenueReports() {
  const {
    records,
    kpis,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    isApplyingLateFee,
    applyingInvoiceId,
    applyLateFee,
  } = useSuperadminBillingRevenueReportsData();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const paginatedRecords = useMemo(
    () => records.slice(page * pageSize, (page + 1) * pageSize),
    [records, page, pageSize],
  );

  const handleSendReminder = (tenant: string, invoiceId: string, amount: number, phone: string) => {
    const raw = (phone || '').trim();
    let digits = raw.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    if (!digits) {
      toast.error(`No phone number on file for ${tenant}. Update library profile before dispatching dunning reminder.`, {
        id: `superadmin:billing_revenue_reports:dunning-missing:${tenant}`,
      });
      return;
    }
    const normalized = digits.length === 10 ? `91${digits}` : digits;
    const msg = `Hello ${tenant}, gentle payment reminder for overdue Smart Library invoice ${invoiceId} (₹${amount.toLocaleString('en-IN')}). Kindly clear dues to avoid service interruption.`;
    const popup = window.open(`https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    toast.success(`Opened WhatsApp dunning reminder for ${tenant} (${raw}).`, {
      id: `superadmin:billing_revenue_reports:dunning:${tenant}`,
    });
  };

  const handleExportCsv = () => {
    const esc = (v: unknown) => `"${(/^[=+\-@\t\r]/.test(String(v ?? '')) ? `'${String(v ?? '')}` : String(v ?? '')).replace(/"/g, '""')}"`;
    const lines = [
      ['Tenant', 'Invoice ID', 'Days Overdue', 'Amount (INR)', 'Contact', 'Phone'].map(esc).join(','),
      ...records.map((r) => [r.tenant, r.invoiceId, r.daysOverdue, r.amount, r.contact, r.phone].map(esc).join(',')),
    ];
    const blob = new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'superadmin_overdue_aging_report.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Overdue aging report exported to CSV', { id: 'superadmin:billing_revenue_reports:aging-export' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto text-xs font-semibold">
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.invoices} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <Receipt size={14} /> <span>Tax Invoices & Billing</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.transactions} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover whitespace-nowrap motion-safe:transition-colors">
          <CreditCard size={14} /> <span>Transactions & Ledger</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.root} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-on-primary shadow-card whitespace-nowrap">
          <BarChart3 size={14} /> <span>Outstanding & Revenue</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card shadow-card">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <BarChart3 className="text-primary-text" size={20} />
            <h1 className="text-lg font-bold text-text-primary tracking-tight">Outstanding Receivables & Revenue Reports</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-border">
              <AlertTriangle size={11} /> Dunning Active
            </span>
          </div>
          <p className="text-xs text-text-secondary">
            Aging analysis of overdue subscription dues, automated dunning dispatch, and monthly/annual collection breakdowns.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isLoading || isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all"
            title="Refresh overdue aging report"
          >
            <RefreshCw size={13} className={isLoading || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all">
            <Download size={14} /> Export Aging CSV
          </button>
        </div>
      </div>

      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>Failed to load outstanding revenue report: {error instanceof Error ? error.message : 'Server error'}</span>
          <button type="button" onClick={() => void refetch()} className="font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">
            Retry Query
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Monthly Collections</div>
          <div className="text-2xl font-extrabold text-success-text font-mono">₹{kpis.monthlyCollectionsInr.toLocaleString('en-IN')}</div>
          <div className="text-xs text-text-secondary mt-1 flex items-center gap-1">
            <TrendingUp size={12} className="text-success-text" /> Current month paid invoices
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Annual Revenue (YTD)</div>
          <div className="text-2xl font-extrabold text-primary-text font-mono">₹{kpis.annualRevenueInr.toLocaleString('en-IN')}</div>
          <div className="text-xs text-text-secondary mt-1">₹{kpis.annualGstInr.toLocaleString('en-IN')} GST Collected</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">0-30 Days Overdue</div>
          <div className="text-2xl font-extrabold text-warning-text font-mono">₹{kpis.overdue0To30Inr.toLocaleString('en-IN')}</div>
          <div className="text-xs text-text-secondary mt-1">{kpis.overdue0To30Count} Delinquent Libraries</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">31-60+ Days Overdue</div>
          <div className="text-2xl font-extrabold text-danger-text font-mono">₹{kpis.overdue31PlusInr.toLocaleString('en-IN')}</div>
          <div className="text-xs mt-1 flex items-center gap-1 text-danger-text">
            <ShieldAlert size={12} /> {kpis.overdue31PlusCount} Eligible for Suspension
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
        <div className="p-4 border-b border-border bg-surface-zebra flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertOctagon size={16} className="text-danger-text shrink-0" />
            <h2 className="text-sm font-bold text-text-primary">Overdue Subscriptions & Automated Dunning Queue</h2>
          </div>
          <span className="text-xs text-text-secondary">{records.length} Pending Collections</span>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="border-b border-border bg-surface-zebra text-text-secondary uppercase tracking-wider font-semibold text-xs whitespace-nowrap">
              <tr>
                <th className="p-3.5">Tenant Library</th>
                <th className="p-3.5">Invoice ID</th>
                <th className="p-3.5">Overdue Days</th>
                <th className="p-3.5 text-right">Outstanding Amount</th>
                <th className="p-3.5">Primary Contact</th>
                <th className="p-3.5 text-right">Dunning Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-text-primary">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-xs text-text-secondary">
                    Loading live overdue receivables from database...
                  </td>
                </tr>
              ) : paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-xs text-text-secondary">
                    No overdue tenant accounts found.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((r) => {
                  const maskedPhone = r.phone && r.phone !== '—'
                    ? r.phone.replace(/.(?=.{4})/g, '*')
                    : '—';
                  const rowBusy = isApplyingLateFee && applyingInvoiceId === r.invoiceId;
                  return (
                    <tr key={r.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="p-3.5 font-bold text-text-primary">{r.tenant || '—'}</td>
                      <td className="p-3.5 font-mono text-primary-text">{r.invoiceId || '—'}</td>
                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${r.daysOverdue > 30 ? 'border-border bg-danger-bg text-danger-text' : 'border-border bg-warning-bg text-warning-text'}`}>
                          <Clock size={10} /> {r.daysOverdue} Days
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-danger-text">₹{r.amount.toLocaleString('en-IN')}</td>
                      <td className="p-3.5">
                        <div className="text-text-primary font-medium">{r.contact || '—'}</div>
                        <div className="text-xs text-text-secondary font-mono">{maskedPhone}</div>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                          <button type="button" onClick={() => handleSendReminder(r.tenant, r.invoiceId, r.amount, r.phone)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-colors" title="Dispatch WhatsApp Dunning Reminder">
                            <Send size={11} /> Remind
                          </button>
                          <button type="button" disabled={rowBusy} onClick={() => void applyLateFee(r.invoiceId)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-warning-bg text-warning-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-colors disabled:opacity-50" title="Apply Late Fee Penalty">
                            {rowBusy ? 'Applying...' : '+₹500 Fee'}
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
        <SuperadminTablePagination page={page} pageSize={pageSize} totalItems={records.length} onPageChange={setPage} onPageSizeChange={setPageSize} itemLabel="delinquent accounts" />
      </div>
    </div>
  );
}
