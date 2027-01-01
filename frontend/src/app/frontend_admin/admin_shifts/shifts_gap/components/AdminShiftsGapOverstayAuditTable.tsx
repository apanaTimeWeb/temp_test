'use client';

import { ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_shifts/shifts_gap/constants/admin_shifts_gap.constants';
import type { ShiftGapAuditRecord } from '@/app/frontend_admin/admin_shifts/shifts_gap/types/AdminShiftsGapTypes';
import { formatAdminShiftsGapCurrency } from '@/app/frontend_admin/admin_shifts/shifts_gap/utils/formatAdminShiftsGapCurrency';
import { exportShiftGapAuditCsv } from '@/app/frontend_admin/admin_shifts/shifts_gap/utils/exportAdminShiftsGapCsv';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { Banknote, Building2, Clock, Download, Lightbulb, Printer, Search, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';

function getBranchBadgeClass() { return 'border-info bg-info-bg text-info-text'; }
interface AdminShiftsGapOverstayAuditTableProps { readonly records?: readonly ShiftGapAuditRecord[]; }
export function AdminShiftsGapOverstayAuditTable({ records = [] }: AdminShiftsGapOverstayAuditTableProps) {
  const t = useTranslations('ADMIN_SHIFTS_GAP');
  const locale = useLocale();
  const { selectedBranch, isAllBranches } = useAdminBranch();
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const getLocalizedRecommendation = useCallback((r: ShiftGapAuditRecord): string => {
    if (r.recommendationTier === 'HIGH_IDLE') return t('gapRecHighIdle');
    if (r.recommendationTier === 'MODERATE_IDLE') return t('gapRecModerateIdle');
    if (r.recommendationTier === 'HEALTHY') return t('gapRecHealthy');
    return r.recommendation;
  }, [t]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchBranch =
        isAllBranches || !selectedBranch
          ? true
          : Boolean(r.branchId) && r.branchId === selectedBranch.id;
      const q = searchQuery.trim().toLowerCase();
      const recText = getLocalizedRecommendation(r).toLowerCase();
      const matchSearch =
        !q ||
        r.shiftName.toLowerCase().includes(q) ||
        r.branchName.toLowerCase().includes(q) ||
        recText.includes(q);
      return matchBranch && matchSearch;
    });
  }, [records, isAllBranches, selectedBranch, searchQuery, getLocalizedRecommendation]);

  useEffect(() => {
    setPage(0);
  }, [searchQuery, selectedBranch?.id, isAllBranches, records.length]);

  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.max(0, Math.min(page, pageCount - 1));

  const paginated = useMemo(() => {
    return filteredRecords.slice(safePage * pageSize, (safePage + 1) * pageSize);
  }, [filteredRecords, safePage, pageSize]);

  const totalMonthlyLeakage = useMemo(() => {
    const currencies = new Set(filteredRecords.map((r) => r.currency).filter(Boolean));
    if (currencies.size > 1) return 0;
    return filteredRecords.reduce((acc, r) => acc + r.monthlyLeakage, 0);
  }, [filteredRecords]);

  const distinctCurrencies = useMemo(() => new Set(filteredRecords.map((r) => r.currency).filter(Boolean)), [filteredRecords]);
  const tableCurrency = distinctCurrencies.size === 1 ? (Array.from(distinctCurrencies)[0] as string) : distinctCurrencies.size > 1 ? 'MULTI' : (records[0]?.currency ?? ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <TrendingDown size={19} className="text-danger-text" aria-hidden="true" />
            {t('auditBreakdownTitle')}
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            {t('auditBreakdownSubtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-3.5 py-1 text-xs font-bold text-danger-text shadow-card">
            <Banknote size={13} aria-hidden="true" />
            {t('totalMonthlyGapOpportunity', { amount: formatAdminShiftsGapCurrency(totalMonthlyLeakage, locale, tableCurrency) })}
          </span>
          <button
            type="button"
            data-testid="admin_shifts_gap-audit-export-csv"
            disabled={filteredRecords.length === 0}
            onClick={() =>
              exportShiftGapAuditCsv({
                records: filteredRecords,
                headers: [
                  t('colBranch'),
                  t('shiftName'),
                  t('colShiftWindow'),
                  t('colCapacity'),
                  t('colFilled'),
                  t('colIdleGap'),
                  t('colGapPercent'),
                  t('colDailyLoss'),
                  t('colMonthlyLeakage'),
                  t('colCurrency'),
                  t('colMonetizationStrategy'),
                ],
                resolveRecommendation: getLocalizedRecommendation,
                successMessage: t('exportAuditCsvSuccess'),
              })
            }
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={14} aria-hidden="true" />
            <span>{t('exportAuditCsv')}</span>
          </button>
          <button
            type="button"
            data-testid="admin_shifts_gap-audit-print"
            disabled={filteredRecords.length === 0}
            onClick={() => { if (typeof window !== 'undefined') window.print(); }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Printer size={14} aria-hidden="true" />
            <span>{typeof t.has === 'function' && t.has('printAudit') ? t('printAudit') : 'Print'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            id="admin-shifts-gap-audit-search"
            name="search"
            maxLength={100}
            type="text"
            aria-label={t('auditSearchPlaceholder')}
            data-testid="admin_shifts_gap-audit-search"
            placeholder={t('auditSearchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-border bg-input ps-9 pe-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {!isAllBranches && selectedBranch && (
          <div className="flex items-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs text-primary-text font-semibold">
            <Building2 size={13} aria-hidden="true" />
            <span>{t('branchScopeLabel', { branch: selectedBranch.name })}</span>
          </div>
        )}
      </div>

      <div className="space-y-3 md:hidden">
        {paginated.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface-highlight p-6 text-center text-xs text-text-secondary">
            {t('noGapRecordsMatch')}
          </div>
        ) : (
          paginated.map((r) => {
            const rowCurrency = r.currency ?? tableCurrency;
            return (
              <article key={`mob-${r.id}`} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-text-primary">{r.shiftName}</div>
                    <div className="text-text-secondary font-mono">{r.timings}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-info bg-info-bg px-2 py-0.5 font-semibold text-info-text">{r.branchName}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-y border-border py-2 text-center font-mono">
                  <div><div className="text-text-secondary">{t('colCapacity')}</div><div className="font-semibold text-text-primary">{r.totalSeats}</div></div>
                  <div><div className="text-text-secondary">{t('colFilled')}</div><div className="font-bold text-success-text">{r.assignedSeats}</div></div>
                  <div><div className="text-text-secondary">{t('colIdleGap')}</div><div className="font-extrabold text-danger-text">{r.gapSeats} ({r.gapPercent}%)</div></div>
                </div>
                <div className="flex items-center justify-between font-mono">
                  <span className="text-text-secondary">{t('colDailyLoss')}: {formatAdminShiftsGapCurrency(r.dailyGapLoss, locale, rowCurrency)}</span>
                  <span className="font-extrabold text-danger-text">{formatAdminShiftsGapCurrency(r.monthlyLeakage, locale, rowCurrency)}</span>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="hidden md:block w-full overflow-x-auto rounded-xl border border-border bg-surface-highlight">
        <table className="w-full text-start text-xs border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-card text-text-secondary font-semibold uppercase tracking-wider">
              <th scope="col" className="py-3 px-2.5 lg:px-3.5">{t('colBranch')}</th>
              <th scope="col" className="py-3 px-2.5 lg:px-3.5">{t('colShiftWindow')}</th>
              <th scope="col" className="py-3 px-2 lg:px-3 text-center">{t('colCapacity')}</th>
              <th scope="col" className="py-3 px-2 lg:px-3 text-center">{t('colFilled')}</th>
              <th scope="col" className="py-3 px-2 lg:px-3 text-center">{t('colIdleGap')}</th>
              <th scope="col" className="py-3 px-2.5 lg:px-3.5 min-w-32 lg:min-w-36">{t('colGapPercent')}</th>
              <th scope="col" className="py-3 px-2.5 lg:px-3.5 text-end">{t('colDailyLoss')}</th>
              <th scope="col" className="py-3 px-2.5 lg:px-3.5 text-end">{t('colMonthlyLeakage')}</th>
              <th scope="col" className="sticky end-0 z-10 border-s border-border bg-card py-3 px-3 lg:px-4 min-w-44 lg:min-w-56 whitespace-normal">{t('colMonetizationStrategy')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-text-primary">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-text-secondary">
                  {t('noGapRecordsMatch')}
                </td>
              </tr>
            ) : (
              paginated.map((r) => {
                const branchBadge = getBranchBadgeClass();
                const rowCurrency = r.currency ?? tableCurrency;
                return (
                  <tr key={r.id} className="group hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="py-3 px-2.5 lg:px-3.5 font-medium whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold text-xs ${branchBadge}`}>
                        <Building2 size={11} className="shrink-0" aria-hidden="true" />
                        <span>{r.branchName}</span>
                      </span>
                    </td>
                    <td className="py-3 px-2.5 lg:px-3.5 whitespace-nowrap">
                      <div className="font-bold text-text-primary">{r.shiftName}</div>
                      <div className="text-xs text-text-secondary font-mono flex items-center gap-1 mt-0.5">
                        <Clock size={11} className="text-info-text" aria-hidden="true" />
                        <span>{r.timings}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2 lg:px-3 text-center font-mono font-semibold text-text-secondary">{r.totalSeats}</td>
                    <td className="py-3 px-2 lg:px-3 text-center font-mono font-bold text-success-text">{r.assignedSeats}</td>
                    <td className="py-3 px-2 lg:px-3 text-center font-mono font-extrabold text-danger-text">{r.gapSeats}</td>
                    <td className="py-3 px-2.5 lg:px-3.5 min-w-32 lg:min-w-36">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-card border border-border overflow-hidden" role="progressbar" aria-valuenow={Math.min(100, Math.max(0, Math.round(r.gapPercent)))} aria-valuemin={0} aria-valuemax={100}>
                          <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" className="h-full w-full block">
                            <rect
                              x={0}
                              y={0}
                              width={Math.min(100, Math.max(0, Math.round(r.gapPercent)))}
                              height={8}
                              rx={4}
                              className={r.gapPercent > 40 ? 'fill-danger' : r.gapPercent > 20 ? 'fill-warning' : 'fill-success'}
                            />
                          </svg>
                        </div>
                        <span className="font-mono text-xs text-text-secondary shrink-0 font-bold">{r.gapPercent}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-2.5 lg:px-3.5 text-end font-mono text-text-secondary font-medium">{formatAdminShiftsGapCurrency(r.dailyGapLoss, locale, rowCurrency)}</td>
                    <td className="py-3 px-2.5 lg:px-3.5 text-end font-mono font-extrabold text-danger-text">
                      {formatAdminShiftsGapCurrency(r.monthlyLeakage, locale, rowCurrency)}
                    </td>
                    <td className="sticky end-0 z-10 border-s border-border bg-surface-highlight group-hover:bg-surface-hover py-3 px-3 lg:px-4 min-w-44 lg:min-w-56">
                      <div className="space-y-1.5">
                        <div className="flex items-start gap-1.5 text-xs text-text-secondary leading-snug">
                          <Lightbulb size={13} className="text-warning-text shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{getLocalizedRecommendation(r)}</span>
                        </div>
                        {r.gapSeats > 0 && (
                          <Link
                            href="/admin/admin_seats/seats_matrix"
                            className="inline-flex min-h-11 items-center rounded-md border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          >
                            {typeof t.has === 'function' && t.has('quickFillCta') ? t('quickFillCta') : 'Quick Fill'}
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <AdminTablePagination
        id="admin-shifts-gap-audit-page-size"
        page={safePage}
        pageSize={pageSize}
        totalRows={filteredRecords.length}
        totalCount={filteredRecords.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        labels={{
          showing: t('paginationShowing'),
          of: t('paginationOf'),
          results: t('paginationResults'),
          rowsPerPage: t('paginationRowsPerPage'),
          previous: t('paginationPrevious'),
          next: t('paginationNext'),
          page: t('paginationPage'),
        }}
      />
    </div>
  );
}

export default AdminShiftsGapOverstayAuditTable;
