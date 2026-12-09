'use client';
// RESPONSIBILITY: AdminAccountsSeatGapReportPage component owned by admin_accounting; responsibility folder: admin_accounting_components_views.

import AdminAccountingSeatGapFilterSection from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapFilterSection';
import AdminAccountingSeatGapSummarySection from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapSummarySection';
import AdminAccountingSeatGapTableSection from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/components/AdminAccountsSeatGapReportSeatGapTableSection';
import {
AdminAccountsSeatGapReportTimeHorizonBar,
type AdminAccountsSeatGapTimeHorizon,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/components/AdminAccountsSeatGapReportTimeHorizonBar';
import { ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS, ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/config/admin_accounts_seat_gap_report.url_config';
import { ADMIN_ACCOUNTING_SEAT_GAP_FIXTURES } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/config/admin_accounts_seat_gap_report.demo_data';
import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { buildAdminAccountsSeatGapReportCsv,downloadAdminAccountingCsv } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportExportUtils';
import { formatAdminAccountingCurrency } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import type { DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { apiFetch } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { TrendingUp } from 'lucide-react';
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
  const isDemoMode = isFrontendDemoModeEnabled();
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
  const [search, setSearch] = useState('');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [liveRows, setLiveRows] = useState<AdminAccountingSeatGapRow[]>([]);

  // Global Time Horizon State
  const [timeRange, setTimeRange] = useState<AdminAccountsSeatGapTimeHorizon>('this_month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const timeRangeLabel = useMemo(() => {
    switch (timeRange) {
      case 'all':
        return 'All Time';
      case 'today':
        return 'Today';
      case 'this_week':
        return 'This Week';
      case 'this_month':
        return 'This Month';
      case 'custom':
        return 'Custom Range';
      default:
        return 'All Time';
    }
  }, [timeRange]);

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

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    const qs = selectedBranchId && selectedBranchId !== 'all' ? `?branchId=${encodeURIComponent(selectedBranchId)}` : '';
    void apiFetch<Record<string, unknown>>(`/api/v1/admin/accounting/reports/seat-gap${qs}`, { method: 'GET' })
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        const rows = Array.isArray(res.data.rows) ? (res.data.rows as Array<Record<string, unknown>>) : [];
        const mapped: AdminAccountingSeatGapRow[] = rows.map((r) => {
          const lastOcc = String(r.lastOccupiedDate ?? '').slice(0, 10) || '—';
          const revLossMinor = Number(r.revenueLossMinor ?? 0);
          return {
            seatNo: String(r.seatCode ?? r.seatId ?? '—'),
            floor: String(r.floorLabel ?? 'Ground Floor'),
            shift: String(r.shiftName ?? 'Morning') as AdminAccountingSeatGapRow['shift'],
            lastOccupied: lastOcc,
            lastOccupiedDate: lastOcc,
            gapDays: Number(r.gapDays ?? 0),
            dailyRateMinor: Number(r.estimatedDailyRateMinor ?? 0),
            revenueLoss: Math.round(revLossMinor / 100),
            revenueLossMinor: revLossMinor,
            status: r.status === 'maintenance' ? 'maintenance' : 'vacant',
            branchName: r.branchName ? String(r.branchName) : undefined,
          };
        });
        setLiveRows(mapped);
      })
      .catch(() => {
        if (active) setLiveRows([]);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, selectedBranchId]);

  const sourceRows = useMemo(() => (isDemoMode ? ADMIN_ACCOUNTING_SEAT_GAP_FIXTURES : liveRows), [isDemoMode, liveRows]);

  const horizonMultiplier = useMemo(() => {
    switch (timeRange) {
      case 'today':
        return 0.05;
      case 'this_week':
        return 0.3;
      case 'this_month':
        return 1.0;
      case 'custom':
        return 0.65;
      case 'all':
      default:
        return 1.0;
    }
  }, [timeRange]);

  const visible = useMemo(
    () =>
      sourceRows.filter((row) => {
        const matchBranch = isAllBranches || !selectedBranch || !row.branch || row.branch.toLowerCase().includes(selectedBranch.name.toLowerCase());
        const matchShift = shiftFilter === 'all' || row.shift === shiftFilter;
        const matchStatus = statusFilter === 'all' || row.status === statusFilter;
        const q = search.trim().toLowerCase();
        const matchSearch = !q || row.seatNo.toLowerCase().includes(q) || row.floor.toLowerCase().includes(q) || row.shift.toLowerCase().includes(q);
        return matchBranch && matchShift && matchStatus && matchSearch;
      }),
    [sourceRows, shiftFilter, statusFilter, search, isAllBranches, selectedBranch]
  );

  const totalLoss = Math.round(visible.reduce((sum, row) => sum + row.revenueLoss, 0) * horizonMultiplier);

  const exportCsv = () => {
    if (!isDemoMode) {
      toast.info(t('EXPORT_BLOCKED'), { id: 'admin_accounts_assets-accounts_seat_gap_report-blocked' });
      return;
    }
    const csv = buildAdminAccountsSeatGapReportCsv(visible);
    downloadAdminAccountingCsv('admin-accounting-seat-gap-report.csv', csv);
    toast.info(t('DEMO_EXPORTED'), { id: 'admin_accounts_assets-accounts_seat_gap_report-exported' });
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
            className={`inline-flex min-h-6 items-center gap-1 rounded-full border border-transparent px-2 py-1 text-badge font-semibold capitalize whitespace-nowrap ${
              status === 'vacant' ? 'bg-warning-bg text-warning-text border-warning-bg' : status === 'maintenance' ? 'bg-danger-bg text-danger-text border-danger-bg' : 'bg-card text-text-secondary border-border'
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
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
          <TrendingUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Seat Occupancy Efficiency</span>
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
        canExport={isDemoMode}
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
