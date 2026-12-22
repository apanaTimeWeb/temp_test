'use client';
// RESPONSIBILITY: Read-only audit panel displaying manager-assessed fines and partial/full waivers for Admin oversight.

import { fetchAdminFinesAndWaivers, type AdminFineWaiverItem } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

function formatMinorInr(minorStr: string): string {
  const n = Number(minorStr || '0');
  const major = Number.isFinite(n) ? n / 100 : 0;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(major);
}

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'border-warning bg-warning-bg text-warning-text',
  PARTIAL: 'border-info bg-info-bg text-info-text',
  OVERDUE: 'border-danger bg-danger-bg text-danger-text',
  PAID: 'border-success bg-success-bg text-success-text',
  WAIVED: 'border-purple-text bg-purple-bg text-purple-text',
};

export function AdminFinanceFinesWaiversPanel({ branchId }: { branchId?: string }) {
  const query = useQuery({
    queryKey: ['admin_finance_payments', 'fines_waivers', branchId ?? 'all'],
    queryFn: () => fetchAdminFinesAndWaivers(branchId),
    staleTime: 30_000,
  });

  const rows: AdminFineWaiverItem[] = query.data ?? [];
  const totalWaivedMinor = rows.reduce((sum, r) => sum + Number(r.waivedMinor || '0'), 0);
  const openCount = rows.filter((r) => ['PENDING', 'PARTIAL', 'OVERDUE'].includes(r.status.toUpperCase())).length;

  if (query.isPending) {
    return (
      <div className="rounded-xl border border-border bg-card p-6" role="status">
        <div className="motion-safe:animate-pulse h-40 w-full rounded-lg bg-skeleton-base" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
        <span className="flex items-center gap-2"><AlertTriangle size={16} strokeWidth={2} /> Failed to load manager fines &amp; waivers.</span>
        <button type="button" onClick={() => void query.refetch()} className="min-h-11 rounded-lg border border-danger bg-card px-3 py-1 text-xs font-semibold text-text-primary cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase">Total Fine Records</p>
          <p className="text-2xl font-bold text-text-primary mt-1">{rows.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase">Open / Unpaid Fines</p>
          <p className="text-2xl font-bold text-warning-text mt-1">{openCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase">Total Waived by Managers</p>
          <p className="text-2xl font-bold text-purple-text mt-1">{formatMinorInr(String(totalWaivedMinor))}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <ShieldAlert size={24} strokeWidth={2} className="text-text-secondary" />
          <p className="text-sm font-semibold text-text-primary">No fines or waivers recorded yet</p>
          <p className="text-xs text-text-secondary">Any lost-key, late-fee, or manual waiver logged by branch managers will appear here for Admin audit.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-highlight text-text-secondary uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Member</th>
                <th scope="col" className="px-4 py-3 font-semibold">Branch</th>
                <th scope="col" className="px-4 py-3 font-semibold">Type</th>
                <th scope="col" className="px-4 py-3 font-semibold">Fine</th>
                <th scope="col" className="px-4 py-3 font-semibold">Waived</th>
                <th scope="col" className="px-4 py-3 font-semibold">Waive Reason</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-surface-hover">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-text-primary">{row.memberName}</div>
                    <div className="font-mono text-text-secondary">{row.smartId || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{row.branchName || '—'}</td>
                  <td className="px-4 py-3 font-medium text-text-primary">{row.fineType}</td>
                  <td className="px-4 py-3 font-mono text-text-primary">{formatMinorInr(row.amountMinor)}</td>
                  <td className="px-4 py-3 font-mono text-purple-text">{formatMinorInr(row.waivedMinor)}</td>
                  <td className="px-4 py-3 text-text-secondary max-w-xs truncate">{row.waiveReason || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[row.status.toUpperCase()] ?? 'border-border bg-card text-text-secondary'}`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{row.dueDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
