'use client';
// RESPONSIBILITY: Render the top-level Monthly Attendance History workspace, section error boundary, and modal drilldown.

import { ManagerAttendanceMonthlyHistoryLoadingState } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryLoadingState';
import { ManagerAttendanceMonthlyHistoryMemberModal } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryMemberModal';
import { ManagerAttendanceMonthlyHistoryRegister } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryRegister';
import { ManagerAttendanceMonthlyHistorySectionErrorBoundary } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistorySectionErrorBoundary';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/config/manager_attendance_monthly_history.url_config';
import {
  buildMonthOptionIds,
  getCurrentMonthId,
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_MONTH_REGEX,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import { useManagerAttendanceMonthlyHistoryData } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/hooks/useManagerAttendanceMonthlyHistoryData';
import { useManagerAttendanceMonthlyHistoryExport } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/hooks/useManagerAttendanceMonthlyHistoryExport';
import type { ManagerAttendanceMonthlyHistoryMainProps } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryMainTypes';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

export default function ManagerAttendanceMonthlyHistoryPage({
  view,
  id,
  smartId,
  month,
}: ManagerAttendanceMonthlyHistoryMainProps) {
  const tManagerUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const tManagerErr = useTranslations('manager.manager_attendance_monthly_history.errors');
  const searchParams = useSearchParams();

  const resolvedId = id ?? searchParams?.get('id') ?? undefined;
  const resolvedSmartId = smartId ?? searchParams?.get('smartId') ?? undefined;
  const rawMonth = month ?? searchParams?.get('month') ?? undefined;
  const resolvedMonth = rawMonth && MANAGER_ATTENDANCE_MONTHLY_HISTORY_MONTH_REGEX.test(rawMonth) ? rawMonth : undefined;
  const resolvedView = view ?? searchParams?.get('view') ?? undefined;

  const currentMonthId = useMemo(() => getCurrentMonthId(), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(resolvedMonth ?? currentMonthId);
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const monthOptions = useMemo(() => {
    const base = buildMonthOptionIds();
    return base.includes(selectedMonth) ? base : [selectedMonth, ...base];
  }, [selectedMonth]);

  const { students, tenantScope, isLoading, isError, errorKey, errorMessage, refetch } =
    useManagerAttendanceMonthlyHistoryData(selectedMonth, {}, { startDate: customStartDate, endDate: customEndDate });
  const { exportServerCsv, authorizeMemberExport, isExportingServerCsv } =
    useManagerAttendanceMonthlyHistoryExport(selectedMonth, tenantScope);

  useEffect(() => {
    if (resolvedMonth) setSelectedMonth(resolvedMonth);
  }, [resolvedMonth]);

  useEffect(() => {
    if (!resolvedId && !resolvedSmartId) return;
    const matched =
      students.find(
        (s) =>
          (resolvedId && s.id === resolvedId) ||
          (resolvedSmartId && s.smartId.toLowerCase() === resolvedSmartId.toLowerCase()),
      ) ?? null;
    if (matched) setSelectedStudentId(matched.id);
  }, [resolvedId, resolvedSmartId, students]);

  const selectedStudent = selectedStudentId
    ? students.find((s) => s.id === selectedStudentId) ?? null
    : null;

  if (isLoading && students.length === 0) {
    return <ManagerAttendanceMonthlyHistoryLoadingState />;
  }

  return (
    <div className="space-y-6 w-full max-w-full" data-route-view={resolvedView} data-route-id={resolvedId}>
      {isError && (
        <div
          role="alert"
          className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span className="text-xs font-semibold text-danger-text">
            {errorMessage || tManagerErr(errorKey ?? 'LOAD_FAILED')}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center justify-center px-4 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer self-start sm:self-auto"
          >
            {tManagerErr('RETRY')}
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center shrink-0">
            <CalendarDays size={20} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-text-primary tracking-tight">
              {tManagerUi('title')}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary mt-0.5">{tManagerUi('subtitle')}</p>
          </div>
        </div>

        <Link
          href={MANAGER_ATTENDANCE_MONTHLY_HISTORY_ROUTES.dailyAttendance}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors self-start sm:self-auto shadow-sm"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>{tManagerUi('back_to_daily')}</span>
        </Link>
      </div>

      <ManagerAttendanceMonthlyHistorySectionErrorBoundary
        sectionName="register"
        title={tManagerErr('MODULE_ERROR')}
        body={tManagerErr('GENERIC_BODY')}
        retryLabel={tManagerErr('RETRY')}
      >
        <ManagerAttendanceMonthlyHistoryRegister
          students={students}
          initialMonth={resolvedMonth}
          selectedMonth={selectedMonth}
          onSelectMonth={(m) => { setCustomStartDate(''); setCustomEndDate(''); setSelectedMonth(m); }}
          customStartDate={customStartDate}
          customEndDate={customEndDate}
          onCustomDateChange={(s, e) => { setCustomStartDate(s); setCustomEndDate(e); }}
          onOpenStudentHistory={(student) => setSelectedStudentId(student.id)}
          onExportServerCsv={exportServerCsv}
          isExportingServerCsv={isExportingServerCsv}
          isError={isError}
          monthOptions={monthOptions}
        />
      </ManagerAttendanceMonthlyHistorySectionErrorBoundary>

      <ManagerAttendanceMonthlyHistoryMemberModal
        isOpen={Boolean(selectedStudent)}
        student={selectedStudent}
        initialMonth={resolvedMonth}
        selectedMonth={selectedMonth}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onSelectMonth={(m) => { setCustomStartDate(''); setCustomEndDate(''); setSelectedMonth(m); }}
        onClose={() => setSelectedStudentId(null)}
        monthOptions={monthOptions}
        onAuthorizeExport={authorizeMemberExport}
      />
    </div>
  );
}
