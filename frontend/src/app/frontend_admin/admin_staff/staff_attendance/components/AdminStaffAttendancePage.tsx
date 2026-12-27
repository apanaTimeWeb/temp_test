'use client';

import { AdminStaffAttendanceCreateButton } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceCreateButton';
import { AdminStaffAttendanceLogTable } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceLogTable';
import {
AdminStaffAttendanceInspectModal,
AdminStaffAttendanceMarkModal,
} from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceMarkModal';
import { AdminStaffAttendanceOverviewSection } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceOverviewSection';
import {
AdminStaffAttendanceLeavesSection,
AdminStaffAttendanceRosterSection,
} from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceRosterSection';
import { useAdminStaffAttendance } from '@/app/frontend_admin/admin_staff/staff_attendance/hooks/useAdminStaffAttendance';
import { format, subDays } from 'date-fns';
import { Calendar,CalendarCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Toaster } from '@/lib/toast';

export function AdminStaffAttendancePage() {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const model = useAdminStaffAttendance();

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const yesterdayStr = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  const derivedDateMode: 'all' | 'today' | 'yesterday' | 'custom' = !model.isDateFilterActive
    ? 'all'
    : model.filters.selectedDate === todayStr
      ? 'today'
      : model.filters.selectedDate === yesterdayStr
        ? 'yesterday'
        : 'custom';
  const [customPickerOpen, setCustomPickerOpen] = useState(false);
  const effectiveDateMode: 'all' | 'today' | 'yesterday' | 'custom' =
    customPickerOpen && derivedDateMode !== 'today' && derivedDateMode !== 'yesterday'
      ? 'custom'
      : derivedDateMode;

  const handleDateModeChange = (mode: 'all' | 'today' | 'yesterday' | 'custom', specificDate?: string) => {
    const curToday = format(new Date(), 'yyyy-MM-dd');
    const curYesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    setCustomPickerOpen(mode === 'custom');
    if (mode === 'all') {
      model.clearDateFilter?.();
    } else if (mode === 'today') {
      model.setSelectedDate(curToday);
    } else if (mode === 'yesterday') {
      model.setSelectedDate(curYesterday);
    } else if (specificDate) {
      model.setSelectedDate(specificDate);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <Toaster position="bottom-right" richColors closeButton />

      {/* Executive ERP Header & Specific Date Navigator */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
                <CalendarCheck className="h-3.5 w-3.5 text-primary-text" />
                {t('HERO_BADGE')}
              </span>
              <AdminStaffAttendanceCreateButton onSuccess={() => model.reload?.()} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              {t('PAGE_TITLE')}
            </h1>
            <p className="text-sm text-text-secondary max-w-2xl">
              {t('PAGE_SUBTITLE')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-surface p-2 shadow-sm">
            <div className="flex flex-wrap items-center rounded-lg bg-surface-highlight p-1 border border-border">
              <button
                type="button"
                aria-pressed={effectiveDateMode === 'all'}
                onClick={() => handleDateModeChange('all')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer ${
                  effectiveDateMode === 'all'
                    ? 'bg-primary text-on-primary shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {t('DATE_ALL')}
              </button>
              <button
                type="button"
                aria-pressed={effectiveDateMode === 'today'}
                onClick={() => handleDateModeChange('today')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer ${
                  effectiveDateMode === 'today'
                    ? 'bg-primary text-on-primary shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {t('DATE_TODAY')}
              </button>
              <button
                type="button"
                aria-pressed={effectiveDateMode === 'yesterday'}
                onClick={() => handleDateModeChange('yesterday')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer ${
                  effectiveDateMode === 'yesterday'
                    ? 'bg-primary text-on-primary shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {t('DATE_YESTERDAY')}
              </button>
              <button
                type="button"
                aria-pressed={effectiveDateMode === 'custom'}
                onClick={() => handleDateModeChange('custom')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer ${
                  effectiveDateMode === 'custom'
                    ? 'bg-primary text-on-primary shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 opacity-70" />
                {t('DATE_PICK')}
              </button>
            </div>

            {effectiveDateMode === 'custom' && (
              <input
                type="date"
                value={model.filters.selectedDate}
                onChange={(e) => handleDateModeChange('custom', e.target.value)}
                aria-label={t('SELECT_CUSTOM_DATE_ARIA')}
                className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-text-primary shadow-inner focus:outline-none focus:ring-1 focus:ring-focus-ring"
              />
            )}

            <div className="text-xs font-medium text-text-secondary border-s border-border ps-2.5 ms-0.5">
              {effectiveDateMode === 'all' ? t('DATE_ALL') : model.filters.selectedDate}
              <span className="ms-1.5 text-text-secondary">· {t('LOGS_COUNT_LABEL', { count: model.records.length })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs & Controls */}
      <AdminStaffAttendanceOverviewSection model={model} />

      {model.isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <div>
            <p className="font-semibold">{t('ERR_TITLE')}</p>
            <p className="text-xs">{model.errorMessage || t('ERR_DESC')}</p>
          </div>
          {model.reload && (
            <button
              type="button"
              onClick={model.reload}
              className="inline-flex min-h-11 items-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('ERR_RETRY')}
            </button>
          )}
        </div>
      )}

      {model.isLoading && model.records.length === 0 && (
        <div role="status" className="rounded-xl border border-border bg-card p-6 text-center text-sm text-text-secondary">
          {t('LOADING_ATTENDANCE')}
        </div>
      )}

      {/* Main Content: Logs vs Roster vs Leaves */}
      {model.filters.tab === 'logs' ? (
        <AdminStaffAttendanceLogTable
          records={model.records}
          onInspect={model.setInspectingRecord}
          onRegularize={model.setRegularizingRecord}
        />
      ) : model.filters.tab === 'roster' ? (
        <AdminStaffAttendanceRosterSection slots={model.rosterSlots} shiftOptions={model.shiftOptions} />
      ) : (
        <AdminStaffAttendanceLeavesSection
          leaveRequests={model.leaveRequests}
          onAction={model.handleLeaveAction}
          pendingLeaveId={model.pendingLeaveId}
          isDecidingLeave={model.isDecidingLeave}
        />
      )}

      {/* Modals */}
      <AdminStaffAttendanceMarkModal
        record={model.regularizingRecord}
        isOpen={model.regularizingRecord !== null}
        isSubmitting={Boolean(model.isRegularizing)}
        onClose={() => model.setRegularizingRecord(null)}
        onSubmit={model.handleRegularizeSubmit}
      />

      <AdminStaffAttendanceInspectModal
        record={model.inspectingRecord}
        isOpen={model.inspectingRecord !== null}
        onClose={() => model.setInspectingRecord(null)}
      />
    </div>
  );
}

export default AdminStaffAttendancePage;

