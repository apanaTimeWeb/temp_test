'use client';

// RESPONSIBILITY: Render the top-level Monthly Attendance History workspace and deep-link member modal drilldown.

import { ManagerAttendanceMonthlyHistoryLoadingState } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryLoadingState';
import { ManagerAttendanceMonthlyHistoryMemberModal } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryMemberModal';
import { ManagerAttendanceMonthlyHistoryRegister } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryRegister';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/config/manager_attendance_monthly_history.url_config';
import { MONTH_OPTIONS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import { useManagerAttendanceMonthlyHistoryData } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/hooks/useManagerAttendanceMonthlyHistoryData';
import type { ManagerAttendanceMonthlyHistoryMainProps } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryMainTypes';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function ManagerAttendanceMonthlyHistoryPage({
  view,
  id,
  smartId,
  month,
}: ManagerAttendanceMonthlyHistoryMainProps) {
  const tManagerUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const searchParams = useSearchParams();
  const resolvedId = id ?? searchParams?.get('id') ?? undefined;
  const resolvedSmartId = smartId ?? searchParams?.get('smartId') ?? undefined;
  const resolvedMonth = month ?? searchParams?.get('month') ?? undefined;
  const resolvedView = view ?? searchParams?.get('view') ?? undefined;

  const [selectedMonth, setSelectedMonth] = useState<string>(resolvedMonth ?? MONTH_OPTIONS[0].id);

  const { students, isLoading, isError, error, refetch } = useManagerAttendanceMonthlyHistoryData(selectedMonth);

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  useEffect(() => {
    if (resolvedMonth) setSelectedMonth(resolvedMonth);
  }, [resolvedMonth]);

  useEffect(() => {
    if (!resolvedId && !resolvedSmartId) return;
    const matched =
      students.find(
        (s) =>
          (resolvedId && s.id === resolvedId) ||
          (resolvedSmartId && s.smartId.toLowerCase() === resolvedSmartId.toLowerCase())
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
      {isError && students.length === 0 && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-danger-text">{error ?? 'Failed to load monthly attendance history.'}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-3 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle border border-border text-primary flex items-center justify-center shrink-0">
            <CalendarDays size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-primary tracking-tight">
              {tManagerUi('title')}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary mt-0.5">{tManagerUi('subtitle')}</p>
          </div>
        </div>

        <Link
          href={MANAGER_ATTENDANCE_MONTHLY_HISTORY_ROUTES.dailyAttendance}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-primary motion-safe:transition-colors self-start sm:self-auto shadow-2xs"
        >
          <ArrowLeft size={14} />
          <span>{tManagerUi('back_to_daily')}</span>
        </Link>
      </div>

      <ManagerAttendanceMonthlyHistoryRegister
        students={students}
        initialMonth={resolvedMonth}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
        onOpenStudentHistory={(student) => setSelectedStudentId(student.id)}
      />

      <ManagerAttendanceMonthlyHistoryMemberModal
        isOpen={Boolean(selectedStudent)}
        student={selectedStudent}
        initialMonth={resolvedMonth}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
        onClose={() => setSelectedStudentId(null)}
      />
    </div>
  );
}
