'use client';
// RESPONSIBILITY: Render the dashboard reports tables grid component within the components feature. It does not own backend persistence or cross-feature business logic.
import type { NativeColumn } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsComponentTypes';
import { ManagerDashboardReportsTableCard } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsTableCard';
import type {
ManagerDashboardReportsConversionRow,
ManagerDashboardReportsData,
ManagerDashboardReportsLockerRow,
ManagerDashboardReportsMaintenanceRow,
ManagerDashboardReportsSeatRow,
ManagerDashboardReportsShiftProfitabilityRow,
ManagerDashboardReportsTableAbsenteeRow,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { formatManagerDashboardReportsCurrency } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsCurrency';
import { formatManagerReportsCalendarDate, formatManagerReportsMonth } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsDateFormatting';
import { useLocale,useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

export function ManagerDashboardReportsTablesGrid({
  data,
  dateRange = 'This Month',
}: {
  data: ManagerDashboardReportsData;
  dateRange?: string;
}) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  const locale = useLocale();

  const shiftLabel = useCallback((value: unknown) => {
    const raw = String(value ?? '');
    return ({
      Morning: tManagerUi('shift_morning'),
      Afternoon: tManagerUi('shift_afternoon'),
      Evening: tManagerUi('shift_evening'),
      Night: tManagerUi('shift_night'),
      'Full Day': tManagerUi('shift_full_day'),
    } as Record<string, string>)[raw] ?? raw;
  }, [tManagerUi]);

  const absentee = useMemo<NativeColumn<ManagerDashboardReportsTableAbsenteeRow>[]>(
    () => [
      { field: 'name', headerName: tManagerUi('name') },
      { field: 'smartId', headerName: tManagerUi('smart_id'), cellClass: 'mgr-table-id' },
      { field: 'shift', headerName: tManagerUi('shift'), cellClass: 'mgr-cell-info', cellRenderer: (p) => shiftLabel(p.value) },
      { field: 'daysAbsent', headerName: tManagerUi('absent_days'), cellClass: 'mgr-cell-danger' },
      { field: 'lastPresent', headerName: tManagerUi('last_present'), cellClass: 'mgr-cell-secondary', cellRenderer: (p) => formatManagerReportsCalendarDate(String(p.value ?? ''), locale) },
    ],
    [tManagerUi, locale, shiftLabel]
  );

  const conversion = useMemo<NativeColumn<ManagerDashboardReportsConversionRow>[]>(
    () => [
      { field: 'month', headerName: tManagerUi('month'), cellRenderer: (p) => formatManagerReportsMonth(String(p.value ?? ''), locale) },
      { field: 'newEnq', headerName: tManagerUi('new_enquiries') },
      { field: 'converted', headerName: tManagerUi('converted') },
      { field: 'rate', headerName: tManagerUi('rate'), cellClass: 'mgr-cell-success' },
    ],
    [tManagerUi, locale]
  );

  const seat = useMemo<NativeColumn<ManagerDashboardReportsSeatRow>[]>(
    () => [
      { field: 'shift', headerName: tManagerUi('shift'), cellClass: 'mgr-cell-primary', cellRenderer: (p) => shiftLabel(p.value) },
      { field: 'occupancy', headerName: tManagerUi('occupancy') },
      { field: 'avgDuration', headerName: tManagerUi('avg_duration'), cellClass: 'mgr-cell-secondary' },
    ],
    [tManagerUi, shiftLabel]
  );

  const locker = useMemo<NativeColumn<ManagerDashboardReportsLockerRow>[]>(
    () => [
      { field: 'type', headerName: tManagerUi('type') },
      { field: 'occupied', headerName: tManagerUi('occupied') },
      { field: 'total', headerName: tManagerUi('total') },
      { field: 'pct', headerName: '%', cellClass: 'mgr-cell-success' },
    ],
    [tManagerUi]
  );

  const statusLabel = useCallback((value: unknown) => {
    const raw = String(value ?? '').toUpperCase();
    return ({
      PENDING: tManagerUi('status_pending'),
      OPEN: tManagerUi('status_open'),
      IN_PROGRESS: tManagerUi('status_in_progress'),
      COMPLETED: tManagerUi('status_completed'),
      MAINTENANCE: tManagerUi('status_maintenance'),
      BROKEN: tManagerUi('status_broken'),
    } as Record<string, string>)[raw] ?? (raw || '—');
  }, [tManagerUi]);

  const maintenance = useMemo<NativeColumn<ManagerDashboardReportsMaintenanceRow>[]>(
    () => [
      { field: 'item', headerName: tManagerUi('item') },
      { field: 'location', headerName: tManagerUi('location'), cellClass: 'mgr-cell-secondary' },
      { field: 'reported', headerName: tManagerUi('reported'), cellClass: 'mgr-cell-secondary', cellRenderer: (p) => (p.value ? formatManagerReportsCalendarDate(String(p.value), locale) : '—') },
      {
        field: 'status',
        headerName: tManagerUi('status_col'),
        cellRenderer: (p) => statusLabel(p.value ?? p.data?.priority ?? ''),
        cellClass: (p) => {
          const st = String(p.value ?? '').toUpperCase();
          if (st === 'PENDING' || st === 'OPEN' || st === 'BROKEN' || p.data?.priority === 'High') return 'mgr-cell-danger';
          if (st === 'IN_PROGRESS' || st === 'MAINTENANCE' || p.data?.priority === 'Medium') return 'mgr-cell-warning';
          return 'mgr-cell-info';
        },
      },
    ],
    [tManagerUi, locale, statusLabel]
  );

  const profitabilityColumns = useMemo<NativeColumn<ManagerDashboardReportsShiftProfitabilityRow>[]>(
    () => [
      { field: 'shift', headerName: tManagerUi('col_shift_tier'), cellClass: 'mgr-cell-primary font-bold' },
      { field: 'timing', headerName: tManagerUi('col_shift_hours'), cellClass: 'mgr-cell-secondary font-mono' },
      {
        field: 'studentsCount',
        headerName: tManagerUi('col_students_enrolled'),
        cellRenderer: (p) => {
          const activeCount = Number(p.value ?? 0);
          const totalCount = p.data?.totalMembersCount;
          if (typeof totalCount === 'number' && totalCount > activeCount) {
            return `${activeCount} (${tManagerUi('total_members_inline', { total: totalCount })})`;
          }
          return String(activeCount);
        },
      },
      {
        field: 'monthlyRate',
        headerName: tManagerUi('col_monthly_fee'),
        cellRenderer: (p) =>
          p.data?.monthlyRateMinor !== undefined
            ? formatManagerDashboardReportsCurrency(p.data.monthlyRateMinor, p.data.currency ?? 'INR', locale, true)
            : formatManagerDashboardReportsCurrency(Number(p.value), p.data?.currency ?? 'INR', locale, false),
      },
      {
        field: 'grossRevenue',
        headerName: tManagerUi('col_gross_monthly_revenue'),
        cellClass: (p) => (Number(p.value) < 0 ? 'mgr-cell-danger font-extrabold' : 'mgr-cell-success font-extrabold'),
        cellRenderer: (p) => {
          const currency = p.data?.currency ?? 'INR';
          const totalText = p.data?.grossRevenueMinor !== undefined
            ? formatManagerDashboardReportsCurrency(p.data.grossRevenueMinor, currency, locale, true)
            : formatManagerDashboardReportsCurrency(Number(p.value), currency, locale, false);
          const inactiveMinor = p.data?.inactiveCollectedMinor;
          const activeMinor = p.data?.activeCollectedMinor;
          if (typeof inactiveMinor === 'number' && inactiveMinor !== 0 && typeof activeMinor === 'number') {
            return (
              <div className="flex flex-col leading-tight">
                <span>{totalText}</span>
                <span className="text-xs font-normal text-text-secondary">
                  {tManagerUi('revenue_split_active_inactive', {
                    active: formatManagerDashboardReportsCurrency(activeMinor, currency, locale, true),
                    inactive: formatManagerDashboardReportsCurrency(inactiveMinor, currency, locale, true),
                  })}
                </span>
              </div>
            );
          }
          return totalText;
        },
      },
      {
        field: 'collectionRate',
        headerName: tManagerUi('col_collection_rate'),
        cellRenderer: (p) => {
          if (p.value === null || p.value === undefined || String(p.value).trim() === '') {
            return <span className="font-semibold text-text-secondary">—</span>;
          }
          const pct = Number.parseFloat(String(p.value)) || 0;
          const tone =
            pct >= 85 ? 'text-success-text' : pct >= 50 ? 'text-warning-text' : 'text-danger-text';
          return <span className={`font-semibold ${tone}`}>{String(p.value)}</span>;
        },
      },
      {
        field: 'marginRating',
        headerName: tManagerUi('col_profitability_margin'),
        cellRenderer: (p) => {
          if (p.value === null || p.value === undefined || String(p.value).trim() === '') {
            return (
              <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold border bg-surface text-text-secondary border-border">
                —
              </span>
            );
          }
          const val = String(p.value);
          const colorClass =
            val === 'High'
              ? 'bg-success-bg text-success-text border-border'
              : val === 'Good'
                ? 'bg-info-bg text-info-text border-border'
                : 'bg-warning-bg text-warning-text border-border';
          const badgeLabel =
            val === 'High'
              ? tManagerUi('margin_high')
              : val === 'Good'
                ? tManagerUi('margin_good')
                : tManagerUi('margin_moderate');
          return (
            <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold border ${colorClass}`}>
              {badgeLabel}
            </span>
          );
        },
      },
    ],
    [tManagerUi, locale]
  );

  const liveBadge = tManagerUi('badge_live');

  return (
    <div className="mgr-reports-table-grid">
      {data.shiftProfitabilityRows && data.shiftProfitabilityRows.length > 0 && (
        <div className="mgr-reports-table-full">
          <ManagerDashboardReportsTableCard<ManagerDashboardReportsShiftProfitabilityRow>
            title={tManagerUi('shift_profitability_title', { scope: dateRange })}
            emptyMessage={tManagerUi('no_report_data_available')}
            rows={data.shiftProfitabilityRows}
            columns={profitabilityColumns}
            getRowKey={(row: ManagerDashboardReportsShiftProfitabilityRow) => `${row.shift}|${row.timing}`}
            height={280}
          />
        </div>
      )}
      <ManagerDashboardReportsTableCard<ManagerDashboardReportsTableAbsenteeRow>
        title={`${tManagerUi('absentee_report')} [${liveBadge}]`}
        emptyMessage={tManagerUi('no_report_data_available')}
        rows={data.absenteeRows}
        columns={absentee}
        getRowKey={(row: ManagerDashboardReportsTableAbsenteeRow) => row.id ?? `${row.smartId}|${row.name}|${row.shift}`}
        height={280}
      />
      <ManagerDashboardReportsTableCard<ManagerDashboardReportsConversionRow>
        title={`${tManagerUi('enquiry_conversion_rate')} [${dateRange}]`}
        emptyMessage={tManagerUi('no_report_data_available')}
        rows={data.conversionRows}
        columns={conversion}
        getRowKey={(row: ManagerDashboardReportsConversionRow) => row.month}
        height={280}
      />
      <ManagerDashboardReportsTableCard<ManagerDashboardReportsSeatRow>
        title={`${tManagerUi('seat_utilization_report')} [${liveBadge}]`}
        emptyMessage={tManagerUi('no_report_data_available')}
        rows={data.seatRows}
        columns={seat}
        getRowKey={(row: ManagerDashboardReportsSeatRow) => `${row.shift}|${row.avgDuration}`}
        height={260}
      />
      <ManagerDashboardReportsTableCard<ManagerDashboardReportsLockerRow>
        title={`${tManagerUi('locker_utilization_report')} [${liveBadge}]`}
        emptyMessage={tManagerUi('no_report_data_available')}
        rows={data.lockerRows}
        columns={locker}
        getRowKey={(row: ManagerDashboardReportsLockerRow) => row.type}
        height={228}
      />
      <div className="mgr-reports-table-full">
        <ManagerDashboardReportsTableCard<ManagerDashboardReportsMaintenanceRow>
          title={`${tManagerUi('pending_maintenance')} [${dateRange}]`}
          emptyMessage={tManagerUi('no_report_data_available')}
          rows={data.maintenanceRows}
          columns={maintenance}
          getRowKey={(row: ManagerDashboardReportsMaintenanceRow) => row.id ?? `${row.item}|${row.location}|${row.reported}`}
          height={260}
        />
      </div>
    </div>
  );
}
