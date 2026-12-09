'use client';
// RESPONSIBILITY: Render the dashboard reports tables grid component within the components feature. It does not own backend persistence or cross-feature business logic.
import type { NativeColumn } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsNativeTable';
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
import { useMemo } from 'react';

export function ManagerDashboardReportsTablesGrid({
  data,
  dateRange = 'This Month',
}: {
  data: ManagerDashboardReportsData;
  dateRange?: string;
}) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  const locale = useLocale();

  const shiftLabel = (value: unknown) => {
    const raw = String(value ?? '');
    return ({
      Morning: tManagerUi('shift_morning'),
      Afternoon: tManagerUi('shift_afternoon'),
      Evening: tManagerUi('shift_evening'),
      Night: tManagerUi('shift_night'),
      'Full Day': tManagerUi('shift_full_day'),
    } as Record<string, string>)[raw] ?? raw;
  };

  const priorityLabel = (value: unknown) => {
    const raw = String(value ?? '');
    return ({
      High: tManagerUi('priority_high'),
      Medium: tManagerUi('priority_medium'),
      Low: tManagerUi('priority_low'),
    } as Record<string, string>)[raw] ?? raw;
  };

  const absentee = useMemo<NativeColumn<ManagerDashboardReportsTableAbsenteeRow>[]>(
    () => [
      { field: 'name', headerName: tManagerUi('name') },
      { field: 'smartId', headerName: tManagerUi('smart_id'), cellClass: 'mgr-table-id' },
      { field: 'shift', headerName: tManagerUi('shift'), cellClass: 'mgr-cell-info', cellRenderer: (p) => shiftLabel(p.value) },
      { field: 'daysAbsent', headerName: tManagerUi('absent_days'), cellClass: 'mgr-cell-danger' },
      { field: 'lastPresent', headerName: tManagerUi('last_present'), cellClass: 'mgr-cell-secondary', cellRenderer: (p) => formatManagerReportsCalendarDate(String(p.value ?? ''), locale) },
    ],
    [tManagerUi, locale]
  );

  const conversion = useMemo<NativeColumn<ManagerDashboardReportsConversionRow>[]>(
    () => [
      { field: 'month', headerName: tManagerUi('month'), cellRenderer: (p) => formatManagerReportsMonth(String(p.value ?? ''), locale) },
      { field: 'newEnq', headerName: tManagerUi('new_enquiries') },
      { field: 'converted', headerName: tManagerUi('converted') },
      { field: 'rate', headerName: tManagerUi('rate'), cellClass: 'mgr-cell-success' },
    ],
    [tManagerUi]
  );

  const seat = useMemo<NativeColumn<ManagerDashboardReportsSeatRow>[]>(
    () => [
      { field: 'shift', headerName: tManagerUi('shift'), cellClass: 'mgr-cell-primary', cellRenderer: (p) => shiftLabel(p.value) },
      { field: 'occupancy', headerName: tManagerUi('occupancy') },
      { field: 'avgDuration', headerName: tManagerUi('avg_duration'), cellClass: 'mgr-cell-secondary' },
    ],
    [tManagerUi]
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

  const maintenance = useMemo<NativeColumn<ManagerDashboardReportsMaintenanceRow>[]>(
    () => [
      { field: 'item', headerName: tManagerUi('item') },
      { field: 'location', headerName: tManagerUi('location'), cellClass: 'mgr-cell-secondary' },
      { field: 'reported', headerName: tManagerUi('reported'), cellClass: 'mgr-cell-secondary', cellRenderer: (p) => formatManagerReportsCalendarDate(String(p.value ?? ''), locale) },
      { field: 'priority', headerName: tManagerUi('priority'), cellRenderer: (p) => priorityLabel(p.value), cellClass: (p) => p.value === 'High' ? 'mgr-cell-danger' : p.value === 'Medium' ? 'mgr-cell-warning' : 'mgr-cell-info' },
    ],
    [tManagerUi, locale]
  );

  const profitabilityColumns = useMemo<NativeColumn<ManagerDashboardReportsShiftProfitabilityRow>[]>(
    () => [
      { field: 'shift', headerName: 'Shift Tier', cellClass: 'mgr-cell-primary font-bold' },
      { field: 'timing', headerName: 'Shift Hours', cellClass: 'mgr-cell-secondary font-mono' },
      { field: 'studentsCount', headerName: 'Students Enrolled' },
      {
        field: 'monthlyRate',
        headerName: 'Monthly Fee',
        cellRenderer: (p) => formatManagerDashboardReportsCurrency(Number(p.value)),
      },
      {
        field: 'grossRevenue',
        headerName: 'Gross Monthly Revenue',
        cellClass: 'mgr-cell-success font-extrabold',
        cellRenderer: (p) => formatManagerDashboardReportsCurrency(Number(p.value)),
      },
      {
        field: 'collectionRate',
        headerName: 'Collection Rate',
        cellRenderer: (p) => (
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {String(p.value)}
          </span>
        ),
      },
      {
        field: 'marginRating',
        headerName: 'Profitability Margin',
        cellRenderer: (p) => {
          const val = String(p.value);
          const colorClass =
            val === 'High'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : val === 'Good'
              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30'
              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
          return (
            <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold border ${colorClass}`}>
              {val} Margin
            </span>
          );
        },
      },
    ],
    []
  );

  return (
    <div className="mgr-reports-table-grid">
      {data.shiftProfitabilityRows && data.shiftProfitabilityRows.length > 0 && (
        <div className="mgr-reports-table-full">
          <ManagerDashboardReportsTableCard<ManagerDashboardReportsShiftProfitabilityRow>
            title={`Shift-wise Profitability & Revenue Breakdown (Morning vs Evening vs Night) [${dateRange}]`}
            emptyMessage={tManagerUi('no_report_data_available')}
            rows={data.shiftProfitabilityRows}
            columns={profitabilityColumns}
            getRowKey={(row: ManagerDashboardReportsShiftProfitabilityRow) => row.shift}
            height={280}
          />
        </div>
      )}
      <ManagerDashboardReportsTableCard<ManagerDashboardReportsTableAbsenteeRow>
        title={`${tManagerUi('absentee_report')} [${dateRange}]`}
        emptyMessage={tManagerUi('no_report_data_available')}
        rows={data.absenteeRows}
        columns={absentee}
        getRowKey={(row: ManagerDashboardReportsTableAbsenteeRow) => row.smartId}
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
        title={`${tManagerUi('seat_utilization_report')} [${dateRange}]`}
        emptyMessage={tManagerUi('no_report_data_available')}
        rows={data.seatRows}
        columns={seat}
        getRowKey={(row: ManagerDashboardReportsSeatRow) => row.shift}
        height={260}
      />
      <ManagerDashboardReportsTableCard<ManagerDashboardReportsLockerRow>
        title={`${tManagerUi('locker_utilization_report')} [${dateRange}]`}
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
          getRowKey={(row: ManagerDashboardReportsMaintenanceRow) => `${row.item}|${row.location}|${row.reported}`}
          height={260}
        />
      </div>
    </div>
  );
}
