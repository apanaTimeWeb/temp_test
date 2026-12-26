'use client';
// RESPONSIBILITY: AdminAccountsSeatGapReportPage component owned by admin_accounting; responsibility folder: admin_accounting_components_views.

import AdminAccountingSeatGapFilterSection from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapFilterSection';
import AdminAccountingSeatGapSummarySection from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapSummarySection';
import AdminAccountingSeatGapTableSection from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapTableSection';
import { AdminAccountsSeatGapReportTimeHorizonBar } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportTimeHorizonBar';
import { useAdminAccountsSeatGapReportData } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/hooks/useAdminAccountsSeatGapReportData';
import { useAdminAccountsSeatGapUrlSync } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/hooks/useAdminAccountsSeatGapUrlSync';
import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { buildAdminAccountsSeatGapReportCsv, downloadAdminAccountingCsv } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportExportUtils';
import {
  formatAdminAccountingCurrency,
  formatGroupedSeatGapLoss,
  matchesSeatGapShiftFilter,
  resolveSeatGapServerDateRange,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';
import type { DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { displayValue } from '@/lib/display_value';
import { toast } from '@/lib/toast';
import { AlertTriangle, RefreshCw, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';

export function AdminAccountsSeatGapReportPage() {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  const { selectedBranch, isAllBranches } = useAdminBranch();
  const url = useAdminAccountsSeatGapUrlSync(selectedBranch?.id);
  const [knownShifts, setKnownShifts] = useState<string[]>([]);

  const serverDateRange = useMemo(
    () => resolveSeatGapServerDateRange(url.timeRange, url.customStartDate, url.customEndDate),
    [url.timeRange, url.customStartDate, url.customEndDate],
  );
  const { sourceRows, totalMatchingSeats, isTruncated, isLoading, isError, errorMessage, refetch } = useAdminAccountsSeatGapReportData({
    shift: url.shiftFilter, status: url.statusFilter, search: url.debouncedSearch,
    startDate: serverDateRange.startDate, endDate: serverDateRange.endDate,
  });

  const timeRangeLabel = ({ all: t('RANGE_ALL_TIME'), today: t('RANGE_TODAY'), this_week: t('RANGE_THIS_WEEK'), this_month: t('RANGE_THIS_MONTH'), custom: t('RANGE_CUSTOM') } as Record<string, string>)[url.timeRange] ?? t('RANGE_ALL_TIME');

  useEffect(() => {
    if (!sourceRows.length) return;
    setKnownShifts((prev) => {
      const merged = new Set(prev);
      for (const r of sourceRows) if (r.shift?.trim()) merged.add(r.shift);
      return merged.size === prev.length ? prev : Array.from(merged).sort((a, b) => a.localeCompare(b));
    });
  }, [sourceRows]);

  const shiftOptions = useMemo(
    () => Array.from(new Set([...knownShifts, ...sourceRows.map((r) => r.shift).filter((s): s is string => Boolean(s?.trim())), ...(url.shiftFilter !== 'all' && url.shiftFilter.trim() ? [url.shiftFilter] : [])])).sort((a, b) => a.localeCompare(b)),
    [knownShifts, sourceRows, url.shiftFilter],
  );

  const visible = useMemo(
    () => sourceRows.filter((row) => {
      if (!isAllBranches && selectedBranch) {
        const matchId = Boolean(row.branchId?.trim() && row.branchId.trim().toLowerCase() === selectedBranch.id.trim().toLowerCase());
        const rb = (row.branch ?? '').trim().toLowerCase();
        if (!matchId && rb !== selectedBranch.name.trim().toLowerCase() && rb !== selectedBranch.id.trim().toLowerCase()) return false;
      }
      if (!matchesSeatGapShiftFilter(row.shift, url.shiftFilter)) return false;
      if (url.statusFilter !== 'all' && row.status !== url.statusFilter) return false;
      const q = url.debouncedSearch.trim().toLowerCase();
      if (!q) return true;
      return row.seatNo.toLowerCase().includes(q) || row.floor.toLowerCase().includes(q) || row.shift.toLowerCase().includes(q) || (row.branch ?? '').toLowerCase().includes(q);
    }),
    [sourceRows, url.shiftFilter, url.statusFilter, url.debouncedSearch, isAllBranches, selectedBranch],
  );

  const reportCurrency = visible[0]?.currency ?? sourceRows[0]?.currency ?? 'INR';
  const totalLossLabel = useMemo(() => formatGroupedSeatGapLoss(visible, locale, reportCurrency), [visible, locale, reportCurrency]);
  const isInvalidCustomRange = Boolean(url.timeRange === 'custom' && serverDateRange.startDate && serverDateRange.endDate && serverDateRange.startDate > serverDateRange.endDate);
  const shiftLabel = useCallback((shift: string) => {
    const normalized = shift.trim().toLowerCase().replace(/\s+shift$/i, '');
    const key = ({ morning: 'MORNING', afternoon: 'AFTERNOON', evening: 'EVENING', night: 'NIGHT', 'full day': 'FULL_DAY', '24-hour': 'TWENTY_FOUR_HOUR', unassigned: 'UNASSIGNED' } as Record<string, 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT' | 'FULL_DAY' | 'TWENTY_FOUR_HOUR' | 'UNASSIGNED'>)[normalized];
    return key ? t(key) : shift || '—';
  }, [t]);

  const exportCsv = () => {
    const csv = buildAdminAccountsSeatGapReportCsv(visible, {
      locale, currency: reportCurrency, formatShift: shiftLabel,
      formatStatus: (st) => (st === 'vacant' ? t('VACANT') : st === 'maintenance' ? t('MAINTENANCE') : st),
    });
    downloadAdminAccountingCsv('admin-accounting-seat-gap-report.csv', csv);
    if (isTruncated) toast.info(t('TRUNCATED_WARNING', { shown: sourceRows.length, total: totalMatchingSeats }), { id: 'admin_accounting-accounts_seat_gap_report-exported-trunc' });
    else toast.success(t('EXPORT_SUCCESS'), { id: 'admin_accounting-accounts_seat_gap_report-exported' });
  };

  const columns = useMemo<DataGridColumn<AdminAccountingSeatGapRow>[]>(() => [
    { field: 'seatNo', headerName: t('SEAT_NO'), sortable: true },
    { field: 'branch', headerName: t('BRANCH'), sortable: true, valueFormatter: ({ value }) => displayValue(value) },
    { field: 'shift', headerName: t('SHIFT'), sortable: true, cellRenderer: ({ value }) => shiftLabel(String(value ?? '')) },
    { field: 'floor', headerName: t('FLOOR'), sortable: true },
    { field: 'lastOccupied', headerName: t('LAST_OCCUPIED'), sortable: true },
    { field: 'gapDays', headerName: t('GAP_DAYS'), sortable: true, valueFormatter: ({ value }) => `${String(value ?? 0)}d` },
    { field: 'revenueLoss', headerName: t('REVENUE_LOSS'), sortable: true, valueFormatter: ({ value, data }) => formatAdminAccountingCurrency(Number(value ?? 0), locale, data.currency ?? reportCurrency) },
    {
      field: 'status', headerName: t('STATUS'), sortable: true,
      cellRenderer: ({ value }) => {
        const status = String(value ?? '');
        const cls = status === 'vacant' ? 'bg-warning-bg text-warning-text border-warning' : status === 'maintenance' ? 'bg-danger-bg text-danger-text border-danger' : 'bg-card text-text-secondary border-border';
        return <span className={`inline-flex min-h-6 items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold capitalize whitespace-nowrap ${cls}`}>{status === 'vacant' ? t('VACANT') : status === 'maintenance' ? t('MAINTENANCE') : status || '—'}</span>;
      },
    },
  ], [t, locale, reportCurrency, shiftLabel]);

  return (
    <div className="space-y-6">
      {isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{errorMessage || t('LOAD_FAILED')}</span></div>
          {!isInvalidCustomRange && (
            <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('RETRY')}</span>
            </button>
          )}
        </div>
      )}
      {isLoading && sourceRows.length === 0 && <div role="status" aria-label={t('LOADING_ARIA')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />}
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
          <TrendingUp className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" /><span>{t('OCCUPANCY_BADGE')}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('TITLE')}</h1>
        <p className="text-sm text-text-secondary">{t('SUBTITLE')}</p>
      </div>
      <AdminAccountsSeatGapReportTimeHorizonBar
        timeRange={url.timeRange} setTimeRange={url.setTimeRange}
        customStartDate={url.customStartDate} setCustomStartDate={url.setCustomStartDate}
        customEndDate={url.customEndDate} setCustomEndDate={url.setCustomEndDate}
        timeRangeLabel={timeRangeLabel} count={visible.length} isInvalidRange={isInvalidCustomRange}
      />
      <AdminAccountingSeatGapSummarySection
        rows={visible} totalLossLabel={totalLossLabel} periodBadge={timeRangeLabel}
        labels={{ summaryAria: t('SUMMARY_ARIA'), totalGapSeats: t('TOTAL_GAP_SEATS'), vacantSeats: typeof t.has === 'function' && t.has('VACANT_SEATS') ? t('VACANT_SEATS') : t('VACANT'), revenueLoss: t('REVENUE_LOSS'), averageGapDays: t('AVG_GAP_DAYS'), underMaintenance: t('UNDER_MAINTENANCE') }}
      />
      <AdminAccountingSeatGapFilterSection
        shift={url.shiftFilter} shiftOptions={shiftOptions} status={url.statusFilter} search={url.search}
        onSearchChange={url.setSearch} onFilterChange={url.updateFilter} onExport={exportCsv} canExport={!isLoading && visible.length > 0} exportBlockedLabel={t('EXPORT_BLOCKED')}
        labels={{ shift: t('SHIFT'), status: t('STATUS'), allShifts: t('ALL_SHIFTS'), morning: t('MORNING'), afternoon: t('AFTERNOON'), evening: t('EVENING'), night: t('NIGHT'), fullDay: t('FULL_DAY'), twentyFourHour: t('TWENTY_FOUR_HOUR'), unassigned: t('UNASSIGNED'), allStatus: t('ALL_STATUS'), vacant: t('VACANT'), maintenance: t('MAINTENANCE'), export: t('EXPORT') }}
      />
      {isTruncated && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-warning bg-warning-bg px-4 py-3 text-xs text-warning-text">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t('TRUNCATED_WARNING', { shown: sourceRows.length, total: totalMatchingSeats })}</span>
        </div>
      )}
      <AdminAccountingSeatGapTableSection rows={visible} columns={columns} emptyMessage={t('NO_GAP_SEATS')} title={t('TITLE')} page={url.tablePage} onPageChange={url.setTablePage} />
    </div>
  );
}

export default AdminAccountsSeatGapReportPage;
