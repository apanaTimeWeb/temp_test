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
  Send,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

export default function SuperadminBillingOutstandingRevenueReports() {
  const { records, applyLocalLateFee } = useSuperadminBillingRevenueReportsData();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const paginatedRecords = useMemo(
    () => records.slice(page * pageSize, (page + 1) * pageSize),
    [records, page, pageSize],
  );

  const handleSendReminder = (tenant: string, phone: string) => {
    toast.success(`Dunning notice dispatched to ${tenant} via WhatsApp & Email (${phone}).`, {
      id: `superadmin:billing_revenue_reports:dunning:${tenant}`,
    });
  };

  const handleExportCsv = () => {
    const esc = (v: unknown) => `"${(/^[=+\-@\t\r]/.test(String(v ?? '')) ? `'${String(v ?? '')}` : String(v ?? '')).replace(/"/g, '""')}"`;
    const lines = [
      ['Tenant', 'Invoice ID', 'Days Overdue', 'Amount (INR)', 'Contact', 'Phone'].map(esc).join(','),
      ...records.map((r) => [r.tenant, r.invoiceId, r.daysOverdue, r.amount, r.contact, r.phone].map(esc).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'superadmin_overdue_aging_report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Overdue aging report exported to CSV', { id: 'superadmin:billing_revenue_reports:aging-export' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-indigo-500/20 pb-3 overflow-x-auto text-xs font-semibold">
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.invoices} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-indigo-950/20 whitespace-nowrap">
          <Receipt size={14} /> <span>Tax Invoices & Billing</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.transactions} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-indigo-950/20 whitespace-nowrap">
          <CreditCard size={14} /> <span>Transactions & Ledger</span>
        </Link>
        <Link href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.root} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 text-white shadow-md whitespace-nowrap">
          <BarChart3 size={14} /> <span>Outstanding & Revenue</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-50/60 dark:from-indigo-950/60 to-slate-50 dark:to-[#0c0f2b] backdrop-blur-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="text-indigo-600 dark:text-indigo-400" size={20} />
            <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Outstanding Receivables & Revenue Reports</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
              <AlertTriangle size={11} /> Dunning Active
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Aging analysis of overdue subscription dues, automated dunning dispatch, and monthly/annual collection breakdowns.
          </p>
        </div>
        <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold cursor-pointer">
          <Download size={14} /> Export Aging CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-emerald-500/20 bg-gradient-to-b from-white dark:from-[#06201a]/80 to-slate-50 dark:to-[#090d29]/95">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">November Collections</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">₹42,939</div>
          <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1">
            <TrendingUp size={12} className="text-emerald-600 dark:text-emerald-400" /> +14.2% MoM growth
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-white dark:from-[#0e1338]/80 to-slate-50 dark:to-[#090d29]/95">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">Annual FY26-27 Revenue</div>
          <div className="text-2xl font-extrabold text-indigo-700 dark:text-indigo-300 font-mono">₹4,82,600</div>
          <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1">₹73,616 GST Collected (18%)</div>
        </div>
        <div className="p-4 rounded-2xl border border-amber-500/20 bg-gradient-to-b from-white dark:from-[#241705]/80 to-slate-50 dark:to-[#090d29]/95">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">0-30 Days Overdue</div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">₹14,750</div>
          <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1">2 Delinquent Libraries</div>
        </div>
        <div className="p-4 rounded-2xl border border-rose-500/20 bg-gradient-to-b from-white dark:from-[#220a14]/80 to-slate-50 dark:to-[#090d29]/95">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">31-60+ Days Overdue</div>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 font-mono">₹5,900</div>
          <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1 text-rose-700 dark:text-rose-300">
            <ShieldAlert size={12} /> Eligible for Suspension
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-indigo-500/25 bg-white dark:bg-[#090d29]/95 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-indigo-500/20 bg-white dark:bg-[#06081a]/95 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertOctagon size={16} className="text-rose-600 dark:text-rose-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Overdue Subscriptions & Automated Dunning Queue</h2>
          </div>
          <span className="text-xs text-slate-600 dark:text-slate-400">{records.length} Pending Collections</span>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="border-b border-indigo-500/15 bg-white dark:bg-[#060818] text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold text-[11px] whitespace-nowrap">
              <tr>
                <th className="p-3.5">Tenant Library</th>
                <th className="p-3.5">Invoice ID</th>
                <th className="p-3.5">Overdue Days</th>
                <th className="p-3.5 text-right">Outstanding Amount</th>
                <th className="p-3.5">Primary Contact</th>
                <th className="p-3.5 text-right">Dunning Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-500/10 text-slate-700 dark:text-slate-300">
              {paginatedRecords.map((r) => (
                <tr key={r.id} className="hover:bg-indigo-500/10 motion-safe:transition-colors">
                  <td className="p-3.5 font-bold text-text-primary">{r.tenant}</td>
                  <td className="p-3.5 font-mono text-indigo-700 dark:text-indigo-300">{r.invoiceId}</td>
                  <td className="p-3.5">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${r.daysOverdue > 30 ? 'border-rose-500/30 bg-rose-500/15 text-rose-400' : 'border-amber-500/30 bg-amber-500/15 text-amber-400'}`}>
                      <Clock size={10} /> {r.daysOverdue} Days
                    </span>
                  </td>
                  <td className="p-3.5 text-right font-mono font-bold text-rose-600 dark:text-rose-400">₹{r.amount.toLocaleString('en-IN')}</td>
                  <td className="p-3.5">
                    <div className="text-slate-800 dark:text-slate-200 font-medium">{r.contact}</div>
                    <div className="text-[10px] text-slate-500">{r.phone}</div>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button type="button" onClick={() => handleSendReminder(r.tenant, r.phone)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-500/30 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/25 text-[11px] font-semibold cursor-pointer" title="Dispatch WhatsApp Dunning Reminder">
                      <Send size={11} /> Remind
                    </button>
                    <button type="button" onClick={() => applyLocalLateFee(r.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 text-[11px] font-semibold cursor-pointer" title="Apply Late Fee Penalty">
                      +₹500 Fee
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SuperadminTablePagination page={page} pageSize={pageSize} totalItems={records.length} onPageChange={setPage} onPageSizeChange={setPageSize} itemLabel="delinquent accounts" />
      </div>
    </div>
  );
}
