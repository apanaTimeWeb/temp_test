'use client';

import type { AdminStaffAttendanceModel } from '@/app/frontend_admin/admin_staff/staff_attendance/types/AdminStaffAttendanceTypes';
import {
  downloadMonthlyAttendanceRegisterCsv,
  downloadMonthlyAttendanceRegisterExcel,
  downloadStaffAttendanceCsv,
  downloadStaffAttendanceExcel,
  printStaffAttendanceRoster,
} from '@/app/frontend_admin/admin_staff/staff_attendance/utils/adminStaffAttendanceExports';
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
  Users,
  UserX,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  model: AdminStaffAttendanceModel;
}

export function AdminStaffAttendanceOverviewSection({ model }: Props) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const exportLabels = {
    csvSuccess: (count: number) => tOr('TOAST_EXPORT_CSV', `Exported ${count} staff attendance records to CSV`, { count }),
    excelSuccess: (count: number) => tOr('TOAST_EXPORT_EXCEL', `Exported ${count} staff attendance records to Excel (.xls)`, { count }),
    monthlyCsvSuccess: (count: number, month: string) => tOr('TOAST_EXPORT_MONTHLY_CSV', `Exported Monthly Attendance Register (${count} rows, ${month}) to CSV`, { count, month }),
    monthlyExcelSuccess: (count: number, month: string) => tOr('TOAST_EXPORT_MONTHLY_EXCEL', `Exported Monthly Attendance Register (${count} rows, ${month}) to Excel (.xls)`, { count, month }),
  };
  const { filters, setTab, setStatusFilter, setSelectedShift, setSearchQuery, kpis } = model;

  const kpiCards = [
    { label: t('KPI_TOTAL_STAFF'), value: kpis.totalStaff, sub: t('SUB_TOTAL_STAFF'), border: 'border-info', iconBg: 'border-info bg-info-bg text-info-text', valueClass: 'text-text-primary', Icon: Users },
    { label: t('KPI_PRESENT'), value: kpis.presentCount, sub: t('SUB_PRESENT'), border: 'border-success', iconBg: 'border-success bg-success-bg text-success-text', valueClass: 'text-success-text', Icon: CheckCircle2 },
    { label: t('KPI_LATE'), value: kpis.lateCount, sub: t('SUB_LATE'), border: 'border-warning', iconBg: 'border-warning bg-warning-bg text-warning-text', valueClass: 'text-warning-text', Icon: Clock },
    { label: t('KPI_ABSENT'), value: kpis.absentCount, sub: t('SUB_ABSENT'), border: 'border-danger', iconBg: 'border-danger bg-danger-bg text-danger-text', valueClass: 'text-danger-text', Icon: UserX },
    { label: t('KPI_ON_LEAVE'), value: kpis.onLeaveCount, sub: t('SUB_ON_LEAVE'), border: 'border-primary', iconBg: 'border-primary bg-info-bg text-primary-text', valueClass: 'text-text-primary', Icon: CalendarCheck },
    { label: t('KPI_ATTENDANCE_RATE'), value: `${kpis.attendanceRatePercent}%`, sub: t('SUB_RATE'), border: 'border-purple-text', iconBg: 'border-purple-text bg-purple-bg text-purple-text', valueClass: 'text-purple-text', Icon: Building2 },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {kpiCards.map(({ label, value, sub, border, iconBg, valueClass, Icon }) => (
          <div key={label} className={`group relative overflow-hidden rounded-2xl border ${border} bg-card p-4 shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:shadow-xl`}>
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{label}</span>
              <div className={`p-2 rounded-xl border ${iconBg}`}>
                <Icon size={15} strokeWidth={2.2} />
              </div>
            </div>
            <p className={`relative z-10 mt-2 text-xl sm:text-2xl font-black tracking-tight tabular-nums ${valueClass}`}>{value}</p>
            <span className="relative z-10 mt-2 block border-t border-border pt-1.5 text-xs font-medium text-text-secondary">{sub}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadStaffAttendanceCsv(model.records, model.filters.selectedDate, exportLabels)}
            disabled={model.records.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-info bg-info-bg px-3 py-2 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            title={t('EXPORT_CSV')}
          >
            <Download size={14} strokeWidth={2} />
            <span>{t('EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadStaffAttendanceExcel(model.records, model.filters.selectedDate, exportLabels)}
            disabled={model.records.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            title={t('EXPORT_EXCEL')}
          >
            <FileSpreadsheet size={14} strokeWidth={2} />
            <span>{t('EXPORT_EXCEL')}</span>
          </button>
          <button
            type="button"
            onClick={() => printStaffAttendanceRoster(model.records, model.filters.selectedDate, kpis.attendanceRatePercent)}
            disabled={model.records.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-primary bg-info-bg px-3 py-2 text-xs font-semibold text-primary-text hover:opacity-90 motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            title={t('EXPORT_PRINT')}
          >
            <Printer size={14} strokeWidth={2} />
            <span>{t('EXPORT_PRINT')}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadMonthlyAttendanceRegisterCsv(model.records, model.filters.selectedDate, exportLabels)}
            disabled={model.records.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-info bg-info-bg px-3 py-2 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            title={t('EXPORT_MONTHLY_CSV')}
          >
            <Download size={14} strokeWidth={2} />
            <span>{t('EXPORT_MONTHLY_CSV')}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadMonthlyAttendanceRegisterExcel(model.records, model.filters.selectedDate, exportLabels)}
            disabled={model.records.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-purple-text bg-purple-bg px-3 py-2 text-xs font-semibold text-purple-text hover:opacity-90 motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            title={t('EXPORT_MONTHLY_EXCEL')}
          >
            <FileSpreadsheet size={14} strokeWidth={2} />
            <span>{t('EXPORT_MONTHLY_EXCEL')}</span>
          </button>
        </div>

        <div role="tablist" aria-label={t('PAGE_TITLE')} className="flex rounded-lg border border-border bg-surface p-1">
          {(['logs', 'roster', 'leaves'] as const).map((tabId) => {
            const labelKey = tabId === 'logs' ? 'TAB_LOGS' : tabId === 'roster' ? 'TAB_ROSTER' : 'TAB_LEAVES';
            return (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={filters.tab === tabId}
                onClick={() => setTab(tabId)}
                className={`min-h-11 rounded-md px-3.5 py-2 text-xs font-semibold motion-safe:transition-all ${
                  filters.tab === tabId ? 'bg-card text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {t(labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text" />
          <input
            id="att-search-input"
            name="search"
            maxLength={100}
            type="text"
            value={filters.searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('SEARCH_PLACEHOLDER')}
            aria-label={t('SEARCH_PLACEHOLDER')}
            className="min-h-11 w-full rounded-lg border border-border bg-input ps-9 pe-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>

        {filters.tab === 'logs' && (
          <div className="flex items-center gap-2">
            <label htmlFor="att-status-filter" className="sr-only">{t('ALL_STATUSES')}</label>
            <select
              id="att-status-filter"
              aria-label={t('ALL_STATUSES')}
              value={filters.statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-11 rounded-lg border border-border bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="all">{t('ALL_STATUSES')}</option>
              <option value="PRESENT">{t('STATUS_PRESENT')}</option>
              <option value="LATE">{t('STATUS_LATE')}</option>
              <option value="ABSENT">{t('STATUS_ABSENT')}</option>
              <option value="ON_LEAVE">{t('STATUS_ON_LEAVE')}</option>
            </select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <label htmlFor="att-shift-filter" className="sr-only">{t('ALL_SHIFTS')}</label>
          <select
            id="att-shift-filter"
            aria-label={t('ALL_SHIFTS')}
            value={filters.selectedShift}
            onChange={(e) => setSelectedShift(e.target.value)}
            className="min-h-11 rounded-lg border border-border bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="all">{t('ALL_SHIFTS')}</option>
            {(model.shiftOptions ?? []).length > 0 ? (
              (model.shiftOptions ?? []).map((shift) => (
                <option key={shift.id} value={shift.name}>
                  {shift.timing ? `${shift.name} (${shift.timing})` : shift.name}
                </option>
              ))
            ) : (
              <option value="__none__" disabled>—</option>
            )}
          </select>
        </div>
      </div>
    </div>
  );
}
export default AdminStaffAttendanceOverviewSection;
