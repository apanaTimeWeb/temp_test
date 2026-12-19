'use client';
// RESPONSIBILITY: AdminAccountsSeatGapReportPage component owned by admin_accounting; responsibility folder: admin_accounting_components_views.

import AdminAccountingSeatGapFilterSection from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapFilterSection';
import AdminAccountingSeatGapSummarySection from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapSummarySection';
import AdminAccountingSeatGapTableSection from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapTableSection';
import {
AdminAccountsSeatGapReportTimeHorizonBar,
type AdminAccountsSeatGapTimeHorizon,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/components/AdminAccountsSeatGapReportTimeHorizonBar';
import { ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS, ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/constants/admin_accounts_seat_gap_report.constants';
import { useAdminAccountsSeatGapReportData } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/hooks/useAdminAccountsSeatGapReportData';
import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { buildAdminAccountsSeatGapReportCsv,downloadAdminAccountingCsv } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportExportUtils';
import { formatAdminAccountingCurrency } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';
import type { DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { AlertTriangle, RefreshCw, TrendingUp } from 'lucide-react';
import { useLocale,useTranslations } from 'next-intl';
import { usePathname,useRouter,useSearchParams } from 'next/navigation';
import { useEffect,useMemo,useState } from 'react';
import { toast } from 'sonner';

/**
 * Renders the accounting seat-gap report by shift and availability status. Dependencies: module-owned shift/status options and report data. Edge cases: empty categories and unknown statuses must not be inferred as available seats.
 */
export function AdminAccountsSeatGapReportPage() {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialShift = searchParams.get('shift');
  const initialStatus = searchParams.get('status');
  const [shiftFilter, setShiftFilter] = useState<(typeof ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS)[number]>(
    ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS.includes(initialShift as (typeof ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS)[number])
      ? (initialShift as (typeof ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS)[number])
      : 'all'
  );
  const [statusFilter, setStatusFilter] = useState<(typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number]>(
    ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS.includes(initialStatus as (typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number])
      ? (initialStatus as (typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number])
      : 'all'
  );
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  // Global Time Horizon State
  const [timeRange, setTimeRange] = useState<AdminAccountsSeatGapTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const serverDateRange = useMemo(() => {
    const formatIso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (timeRange === 'today') {
      const iso = formatIso(today);
      return { startDate: iso, endDate: iso };
    }
    if (timeRange === 'this_week') {
      const ws = new Date(today);
      ws.setDate(today.getDate() - today.getDay());
      return { startDate: formatIso(ws), endDate: formatIso(today) };
    }
    if (timeRange === 'this_month') {
      const ms = new Date(today.getFullYear(), today.getMonth(), 1);
      return { startDate: formatIso(ms), endDate: formatIso(today) };
    }
    if (timeRange === 'custom') {
      return {
        startDate: customStartDate && /^\d{4}-\d{2}-\d{2}$/.test(customStartDate) ? customStartDate : undefined,
        endDate: customEndDate && /^\d{4}-\d{2}-\d{2}$/.test(customEndDate) ? customEndDate : undefined,
      };
    }
    return {};
  }, [timeRange, customStartDate, customEndDate]);

  const { sourceRows, isLoading, isError, errorMessage, refetch, selectedBranch, isAllBranches } = useAdminAccountsSeatGapReportData({
    shift: shiftFilter,
    status: statusFilter,
    search: debouncedSearch,
    startDate: serverDateRange.startDate,
    endDate: serverDateRange.endDate,
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
    else params.delete('q');
    const nextStr = params.toString();
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      router.replace(`${pathname}${nextStr ? `?${nextStr}` : ''}`, { scroll: false });
    }
  }, [debouncedSearch, pathname, router, searchParams]);

  const timeRangeLabel = useMemo(() => {
    switch (timeRange) {
      case 'all':
        return t('RANGE_ALL_TIME');
      case 'today':
        return t('RANGE_TODAY');
      case 'this_week':
        return t('RANGE_THIS_WEEK');
      case 'this_month':
        return t('RANGE_THIS_MONTH');
      case 'custom':
        return t('RANGE_CUSTOM');
      default:
        return t('RANGE_ALL_TIME');
    }
  }, [timeRange, t]);

  useEffect(() => {
    const nextShift = searchParams.get('shift');
    const normalizedShift = ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS.includes(nextShift as (typeof ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS)[number])
      ? (nextShift as (typeof ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS)[number])
      : 'all';
    const nextStatus = searchParams.get('status');
    const normalizedStatus = ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS.includes(nextStatus as (typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number])
      ? (nextStatus as (typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number])
      : 'all';
    if (normalizedShift !== shiftFilter) setShiftFilter(normalizedShift);
    if (normalizedStatus !== statusFilter) setStatusFilter(normalizedStatus);
  }, [searchParams, shiftFilter, statusFilter]);

  const updateFilter = (key: 'shift' | 'status', value: string) => {
    if (key === 'shift') setShiftFilter(value as (typeof ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS)[number]);
    else setStatusFilter(value as (typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number]);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') params.delete(key);
    else params.set(key, value);
    router.replace(`${pathname}${params.size ? `?${params.toString()}` : ''}`, { scroll: false });
  };

  const visible = useMemo(
    () =>
      sourceRows.filter((row) => {
        const matchBranch = isAllBranches || !selectedBranch || !row.branch || row.branch.toLowerCase().includes(selectedBranch.name.toLowerCase());
        const matchShift = shiftFilter === 'all' || row.shift === shiftFilter;
        const matchStatus = statusFilter === 'all' || row.status === statusFilter;
        const q = debouncedSearch.trim().toLowerCase();
        const matchSearch = !q || row.seatNo.toLowerCase().includes(q) || row.floor.toLowerCase().includes(q) || row.shift.toLowerCase().includes(q);
        return matchBranch && matchShift && matchStatus && matchSearch;
      }),
    [sourceRows, shiftFilter, statusFilter, debouncedSearch, isAllBranches, selectedBranch]
  );

  const totalLoss = visible.reduce((sum, row) => sum + row.revenueLoss, 0);

  const exportCsv = () => {
    const csv = buildAdminAccountsSeatGapReportCsv(visible);
    downloadAdminAccountingCsv('admin-accounting-seat-gap-report.csv', csv);
    toast.success(t('EXPORT_SUCCESS'), { id: 'admin_accounts_assets-accounts_seat_gap_report-exported' });
  };

  const columns: DataGridColumn<AdminAccountingSeatGapRow>[] = [
    { field: 'seatNo', headerName: t('SEAT_NO'), sortable: true },
    {
      field: 'shift',
      headerName: t('SHIFT'),
      sortable: true,
      cellRenderer: ({ value }) => {
        const shift = String(value ?? '');
        const key = ({ Morning: 'MORNING', Afternoon: 'AFTERNOON', Night: 'NIGHT' } as const)[shift as 'Morning' | 'Afternoon' | 'Night'];
        return key ? t(key) : shift || '—';
      },
    },
    { field: 'floor', headerName: t('FLOOR'), sortable: true },
    { field: 'lastOccupied', headerName: t('LAST_OCCUPIED'), sortable: true },
    { field: 'gapDays', headerName: t('GAP_DAYS'), sortable: true, valueFormatter: ({ value }) => `${String(value ?? 0)}d` },
    { field: 'revenueLoss', headerName: t('REVENUE_LOSS'), sortable: true, valueFormatter: ({ value }) => formatAdminAccountingCurrency(Number(value ?? 0), locale) },
    {
      field: 'status',
      headerName: t('STATUS'),
      sortable: true,
      cellRenderer: ({ value }) => {
        const status = String(value ?? '');
        const known = status === 'vacant' || status === 'maintenance';
        return (
          <span
            className={`inline-flex min-h-6 items-center gap-1 rounded-full border px-2 py-1 text-badge font-semibold capitalize whitespace-nowrap ${
              status === 'vacant' ? 'bg-warning-bg text-warning-text border-warning' : status === 'maintenance' ? 'bg-danger-bg text-danger-text border-danger' : 'bg-card text-text-secondary border-border'
            }`}
          >
            {status === 'vacant' ? t('VACANT') : status === 'maintenance' ? t('MAINTENANCE') : known ? status : status || '—'}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage || t('LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('RETRY')}</span>
          </button>
        </div>
      )}

      {isLoading && sourceRows.length === 0 && (
        <div role="status" aria-label={t('LOADING_ARIA')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      )}
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
          <TrendingUp className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
          <span>{t('OCCUPANCY_BADGE')}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('TITLE')}</h1>
        <p className="text-sm text-text-secondary">{t('SUBTITLE')}</p>
      </div>

      {/* Global Time Horizon Selector */}
      <AdminAccountsSeatGapReportTimeHorizonBar
        timeRange={timeRange}
        setTimeRange={setTimeRange}
        customStartDate={customStartDate}
        setCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        setCustomEndDate={setCustomEndDate}
        timeRangeLabel={timeRangeLabel}
        count={visible.length}
      />

      <AdminAccountingSeatGapSummarySection
        rows={visible}
        totalLossLabel={formatAdminAccountingCurrency(totalLoss, locale)}
        labels={{
          totalGapSeats: t('TOTAL_GAP_SEATS'),
          revenueLoss: t('REVENUE_LOSS'),
          averageGapDays: t('AVG_GAP_DAYS'),
          underMaintenance: t('UNDER_MAINTENANCE'),
        }}
        periodBadge={timeRangeLabel}
      />
      <AdminAccountingSeatGapFilterSection
        shift={shiftFilter}
        status={statusFilter}
        search={search}
        onSearchChange={setSearch}
        onFilterChange={updateFilter}
        onExport={exportCsv}
        canExport={true}
        exportBlockedLabel={t('EXPORT_BLOCKED')}
        labels={{
          shift: t('SHIFT'),
          status: t('STATUS'),
          allShifts: t('ALL_SHIFTS'),
          morning: t('MORNING'),
          afternoon: t('AFTERNOON'),
          night: t('NIGHT'),
          allStatus: t('ALL_STATUS'),
          vacant: t('VACANT'),
          maintenance: t('MAINTENANCE'),
          export: t('EXPORT'),
        }}
      />
      <AdminAccountingSeatGapTableSection rows={visible} columns={columns} emptyMessage={t('NO_GAP_SEATS')} title={t('TITLE')} />
    </div>
  );
}

export default AdminAccountsSeatGapReportPage;
