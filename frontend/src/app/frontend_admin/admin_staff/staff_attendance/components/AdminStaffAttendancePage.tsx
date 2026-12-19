'use client';

import { ApiResponseError } from '@/lib/apiSchema';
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
import { Toaster } from 'sonner';

export function AdminStaffAttendancePage() {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const model = useAdminStaffAttendance();

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const yesterdayStr = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  const [dateMode, setDateMode] = useState<'all' | 'today' | 'yesterday' | 'custom'>('all');

  const handleDateModeChange = (mode: 'all' | 'today' | 'yesterday' | 'custom', specificDate?: string) => {
    setDateMode(mode);
    if (mode === 'all') {
      model.clearDateFilter?.();
    } else if (mode === 'today') {
      model.setSelectedDate(todayStr);
    } else if (mode === 'yesterday') {
      model.setSelectedDate(yesterdayStr);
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
                <CalendarCheck className="h-3.5 w-3.5 text-primary" />
                {t('HERO_BADGE')}
              </span>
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
                onClick={() => handleDateModeChange('all')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  dateMode === 'all'
                    ? 'bg-primary text-primary-contrast shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {t('DATE_ALL')}
              </button>
              <button
                type="button"
                onClick={() => handleDateModeChange('today')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  dateMode === 'today'
                    ? 'bg-primary text-primary-contrast shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {t('DATE_TODAY')}
              </button>
              <button
                type="button"
                onClick={() => handleDateModeChange('yesterday')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  dateMode === 'yesterday'
                    ? 'bg-primary text-primary-contrast shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {t('DATE_YESTERDAY')}
              </button>
              <button
                type="button"
                onClick={() => handleDateModeChange('custom')}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  dateMode === 'custom'
                    ? 'bg-primary text-primary-contrast shadow-sm motion-safe:scale-[1.02]'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 opacity-70" />
                {t('DATE_PICK')}
              </button>
            </div>

            {dateMode === 'custom' && (
              <input maxLength={100}
                type="date"
                value={model.filters.selectedDate}
                onChange={(e) => handleDateModeChange('custom', e.target.value)}
                aria-label={t('SELECT_CUSTOM_DATE_ARIA')}
                className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-text-primary shadow-inner focus:outline-none focus:ring-1 focus:ring-primary"
              />
            )}

            <div className="text-xs font-medium text-text-secondary border-l border-border pl-2.5 ml-0.5">
              {dateMode === 'all' ? t('DATE_ALL') : model.filters.selectedDate}
              <span className="ml-1.5 text-text-muted">· {t('LOGS_COUNT_LABEL', { count: model.records.length })}</span>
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
            <p className="text-xs">{model.error instanceof ApiResponseError ? model.error.message : t('ERR_DESC')}</p>
          </div>
          {model.reload && (
            <button
              type="button"
              onClick={model.reload}
              className="inline-flex min-h-11 items-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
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
        <AdminStaffAttendanceRosterSection slots={model.rosterSlots} />
      ) : (
        <AdminStaffAttendanceLeavesSection
          leaveRequests={model.leaveRequests}
          onAction={model.handleLeaveAction}
        />
      )}

      {/* Modals */}
      <AdminStaffAttendanceMarkModal
        record={model.regularizingRecord}
        isOpen={model.regularizingRecord !== null}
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

