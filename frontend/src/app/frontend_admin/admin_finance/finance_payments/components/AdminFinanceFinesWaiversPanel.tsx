'use client';
// RESPONSIBILITY: Read-only audit panel displaying manager-assessed fines and partial/full waivers for Admin oversight.

import { ADMIN_FINANCE_PAYMENTS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments.query_keys';
import { fetchAdminFinesAndWaivers, type AdminFineWaiverItem } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { escapeAdminFinanceCsvCell } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsCsvUtils';
import { resolveAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/resolveAdminFinancePaymentsErrorMessage';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { getCurrentUser } from '@/lib/auth';
import { toast } from '@/lib/toast';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Download, Printer, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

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
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(0);
  }, [branchId]);

  const currentUser = getCurrentUser('admin');
  const query = useQuery({
    queryKey: ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.list(
      {
        branchId: branchId ?? 'all',
        libraryId: currentUser?.libraryId ?? null,
        userId: currentUser?.userId ?? null,
        ...(currentUser?.role ? { role: currentUser.role } : {}),
      },
      { resource: 'fines_waivers' },
    ),
    queryFn: () => fetchAdminFinesAndWaivers(branchId),
    staleTime: 30_000,
  });

  const rows: AdminFineWaiverItem[] = query.data ?? [];
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const effectivePage = Math.min(page, totalPages - 1);
  const paginatedRows = rows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);
  const totalWaivedByCurr = new Map<string, number>();
  for (const r of rows) {
    const ccy = String((r as AdminFineWaiverItem & { currency?: string }).currency ?? 'INR').toUpperCase();
    totalWaivedByCurr.set(ccy, (totalWaivedByCurr.get(ccy) ?? 0) + Number(r.waivedMinor || '0'));
  }
  const ccyDecimals = (ccy: string) => (['JPY', 'KRW', 'VND', 'CLP', 'IDR', 'ISK', 'PYG', 'UGX'].includes(ccy) ? 0 : ['BHD', 'JOD', 'KWD', 'OMR', 'TND'].includes(ccy) ? 3 : 2);
  const formattedTotalWaived = totalWaivedByCurr.size === 0
    ? formatMinorInr('0')
    : Array.from(totalWaivedByCurr.entries()).map(([ccy, minor]) => {
        const dec = ccyDecimals(ccy);
        return new Intl.NumberFormat(ccy === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: ccy, maximumFractionDigits: dec }).format(Number.isFinite(minor) ? minor / 10 ** dec : 0);
      }).join(' · ');
  const openCount = rows.filter((r) => ['PENDING', 'PARTIAL', 'OVERDUE'].includes(r.status.toUpperCase())).length;

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    const header = [
      tl('FINES_COL_MEMBER', 'Member'),
      t('SMART_ID'),
      t('COL_BRANCH'),
      tl('FINES_COL_TYPE', 'Type'),
      tl('FINES_COL_FINE', 'Fine'),
      tl('FINES_COL_WAIVED', 'Waived'),
      tl('FINES_COL_WAIVE_REASON', 'Waive Reason'),
      t('STATUS'),
      tl('FINES_COL_DUE_DATE', 'Due Date'),
    ];
    const csvRows = [
      header,
      ...rows.map((r) => {
        const ccy = String((r as AdminFineWaiverItem & { currency?: string }).currency ?? 'INR').toUpperCase();
        const dec = ccyDecimals(ccy);
        const scale = 10 ** dec;
        return [
          r.memberName,
          r.smartId ?? '',
          r.branchName ?? '',
          r.fineType,
          (Number(r.amountMinor || '0') / scale).toFixed(dec),
          (Number(r.waivedMinor || '0') / scale).toFixed(dec),
          r.waiveReason ?? '',
          r.status,
          r.dueDate,
        ];
      }),
    ];
    const csv = `\uFEFF${csvRows.map((row) => row.map(escapeAdminFinanceCsvCell).join(',')).join('\r\n')}`;
    const href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href, download: 'admin-finance-fines-waivers.csv', hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    toast.success(tl('FINES_CSV_DOWNLOADED', 'Fines & waivers CSV downloaded.'), { id: 'admin-finance-fines-csv' });
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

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
        <span className="flex items-center gap-2"><AlertTriangle size={16} strokeWidth={2} aria-hidden="true" /> {resolveAdminFinancePaymentsErrorMessage(query.error, { network: t('PAYMENT_ERROR_NETWORK'), timeout: t('PAYMENT_ERROR_TIMEOUT'), generic: tl('FINES_LOAD_ERROR', 'Failed to load manager fines & waivers.') })}</span>
        <button type="button" onClick={() => void query.refetch()} className="min-h-11 rounded-lg border border-danger bg-card px-3 py-1 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
          {t('RETRY')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase">{tl('FINES_KPI_TOTAL', 'Total Fine Records')}</p>
          <p className="text-2xl font-bold text-text-primary mt-1 tabular-nums">{rows.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase">{tl('FINES_KPI_OPEN', 'Open / Unpaid Fines')}</p>
          <p className="text-2xl font-bold text-warning-text mt-1 tabular-nums">{openCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase">{tl('FINES_KPI_WAIVED', 'Total Waived by Managers')}</p>
          <p className="text-2xl font-bold text-purple-text mt-1 tabular-nums">{formattedTotalWaived}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          data-testid="admin_finance_payments-fines-export-csv"
          onClick={handleExportCsv}
          disabled={rows.length === 0}
          aria-label={tl('FINES_EXPORT_CSV_ARIA', 'Export fines and waivers to CSV')}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Download size={14} strokeWidth={2} className="text-info-text" aria-hidden="true" />
          <span>{tl('FINES_EXPORT_CSV', 'Export CSV')}</span>
        </button>
        <button
          type="button"
          data-testid="admin_finance_payments-fines-print"
          onClick={handlePrint}
          disabled={rows.length === 0}
          title={tl('FINES_PRINT_TITLE', 'Print Fines & Waivers Audit')}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Printer size={14} strokeWidth={2} className="text-info-text" aria-hidden="true" />
          <span>{tl('FINES_PRINT', 'Print')}</span>
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <ShieldAlert size={24} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
          <p className="text-sm font-semibold text-text-primary">{tl('FINES_EMPTY_TITLE', 'No fines or waivers recorded yet')}</p>
          <p className="text-xs text-text-secondary">{tl('FINES_EMPTY_DESC', 'Any lost-key, late-fee, or manual waiver logged by branch managers will appear here for Admin audit.')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 md:hidden" aria-label={tl('FINES_TABLE_LABEL', 'Fines and waivers')}>
            {paginatedRows.map((row) => (
              <article key={row.id} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-text-primary truncate">{row.memberName}</div>
                    <div className="font-mono text-text-secondary">{row.smartId || '—'} · {row.branchName || '—'}</div>
                  </div>
                  <span className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[row.status.toUpperCase()] ?? 'border-border bg-card text-text-secondary'}`}>
                    {row.status}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2">
                  <div><dt className="text-text-secondary">{tl('FINES_COL_TYPE', 'Type')}</dt><dd className="font-medium text-text-primary">{row.fineType}</dd></div>
                  <div><dt className="text-text-secondary">{tl('FINES_COL_DUE_DATE', 'Due Date')}</dt><dd className="font-mono text-text-primary">{row.dueDate}</dd></div>
                  <div><dt className="text-text-secondary">{tl('FINES_COL_FINE', 'Fine')}</dt><dd className="font-mono font-semibold text-text-primary tabular-nums">{formatMinorInr(row.amountMinor)}</dd></div>
                  <div><dt className="text-text-secondary">{tl('FINES_COL_WAIVED', 'Waived')}</dt><dd className="font-mono font-semibold text-purple-text tabular-nums">{formatMinorInr(row.waivedMinor)}</dd></div>
                  {row.waiveReason ? (
                    <div className="col-span-2"><dt className="text-text-secondary">{tl('FINES_COL_WAIVE_REASON', 'Waive Reason')}</dt><dd className="text-text-primary break-words">{row.waiveReason}</dd></div>
                  ) : null}
                </dl>
              </article>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto rounded-xl border border-border bg-card shadow-card">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-border bg-surface-highlight text-text-secondary uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">{tl('FINES_COL_MEMBER', 'Member')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{t('COL_BRANCH')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{tl('FINES_COL_TYPE', 'Type')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{tl('FINES_COL_FINE', 'Fine')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{tl('FINES_COL_WAIVED', 'Waived')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{tl('FINES_COL_WAIVE_REASON', 'Waive Reason')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{t('STATUS')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{tl('FINES_COL_DUE_DATE', 'Due Date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-hover">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-text-primary">{row.memberName}</div>
                      <div className="font-mono text-text-secondary">{row.smartId || '—'}</div>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{row.branchName || '—'}</td>
                    <td className="px-4 py-3 font-medium text-text-primary">{row.fineType}</td>
                    <td className="px-4 py-3 font-mono text-text-primary tabular-nums">{formatMinorInr(row.amountMinor)}</td>
                    <td className="px-4 py-3 font-mono text-purple-text tabular-nums">{formatMinorInr(row.waivedMinor)}</td>
                    <td className="px-4 py-3 text-text-secondary max-w-xs truncate" title={row.waiveReason || undefined}>{row.waiveReason || '—'}</td>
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

          <AdminTablePagination
            page={effectivePage}
            pageSize={pageSize}
            totalRows={rows.length}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(0);
            }}
            labels={{
              showing: tl('PAGINATION_SHOWING', 'Showing'),
              of: tl('PAGINATION_OF', 'of'),
              results: tl('PAGINATION_RESULTS', 'results'),
              rowsPerPage: tl('PAGINATION_ROWS_PER_PAGE', 'Rows per page:'),
              previous: tl('PAGINATION_PREV', 'Previous'),
              next: tl('PAGINATION_NEXT', 'Next'),
              page: tl('PAGINATION_PAGE', 'Page'),
            }}
          />
        </div>
      )}
    </div>
  );
}
