'use client';
// RESPONSIBILITY: Coordinate localized monthly attendance register filters, KPI aggregates, and table view.

import { ManagerAttendanceMonthlyHistoryKpis } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryKpis';
import { ManagerAttendanceMonthlyHistoryRegisterTable } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryRegisterTable';
import { ManagerAttendanceMonthlyHistoryToolbar } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryToolbar';
import {
  buildMonthOptionIds,
  getCurrentMonthId,
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import { useManagerAttendanceMonthlyHistoryDebounce } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/hooks/useManagerAttendanceMonthlyHistoryDebounce';
import type {
  Student,
  StudentMonthlyAttendanceSummary,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import {
  formatMonthLabel,
  getStudentMonthlyAttendance,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryUtilities';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

interface ManagerAttendanceMonthlyHistoryRegisterProps {
  students: Student[];
  onOpenStudentHistory: (student: Student) => void;
  initialMonth?: string;
  selectedMonth?: string;
  onSelectMonth?: (monthId: string) => void;
  customStartDate?: string;
  customEndDate?: string;
  onCustomDateChange?: (startDate: string, endDate: string) => void;
  onExportServerCsv?: () => void;
  isExportingServerCsv?: boolean;
  isError?: boolean;
  monthOptions?: string[];
}

export function ManagerAttendanceMonthlyHistoryRegister({
  students,
  onOpenStudentHistory,
  initialMonth,
  selectedMonth: controlledMonth,
  onSelectMonth,
  customStartDate,
  customEndDate,
  onCustomDateChange,
  onExportServerCsv,
  isExportingServerCsv = false,
  isError = false,
  monthOptions: providedMonthOptions,
}: ManagerAttendanceMonthlyHistoryRegisterProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const locale = useLocale();
  const currentMonthId = useMemo(() => getCurrentMonthId(), []);

  const [internalMonth, setInternalMonth] = useState<string>(initialMonth || currentMonthId);
  const selectedMonth = controlledMonth ?? internalMonth;
  const setSelectedMonth = (nextMonth: string) => {
    if (onSelectMonth) onSelectMonth(nextMonth);
    else setInternalMonth(nextMonth);
  };
  const [selectedShift, setSelectedShift] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearch = useManagerAttendanceMonthlyHistoryDebounce(
    searchQuery,
    MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.DEBOUNCE_MS,
  );

  useEffect(() => {
    if (initialMonth && !controlledMonth) setInternalMonth(initialMonth);
  }, [initialMonth, controlledMonth]);

  const monthOptions = useMemo(() => {
    const base = providedMonthOptions ?? buildMonthOptionIds();
    return base.includes(selectedMonth) ? base : [selectedMonth, ...base];
  }, [providedMonthOptions, selectedMonth]);

  const hasCustomRange = Boolean(customStartDate && customEndDate);
  const rangeKey = hasCustomRange ? `${customStartDate}..${customEndDate}` : selectedMonth;
  const monthlySummaries: StudentMonthlyAttendanceSummary[] = useMemo(
    () => students.map((s) => getStudentMonthlyAttendance(s, rangeKey, locale)),
    [students, rangeKey, locale],
  );

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return monthlySummaries.filter((item) => {
      const matchShift =
        selectedShift === 'All' || item.shift.toLowerCase().includes(selectedShift.toLowerCase());
      const matchSearch =
        !q ||
        item.studentName.toLowerCase().includes(q) ||
        item.smartId.toLowerCase().includes(q) ||
        item.seat.toLowerCase().includes(q);
      return matchShift && matchSearch;
    });
  }, [monthlySummaries, selectedShift, debouncedSearch]);

  const totalEnrolled = filtered.length;
  const avgAttendance =
    totalEnrolled > 0
      ? Math.round((filtered.reduce((acc, curr) => acc + curr.attendanceRate, 0) / totalEnrolled) * 10) / 10
      : 0;
  const highAttendanceCount = filtered.filter(
    (s) => s.attendanceRate >= MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.ATTENDANCE_HIGH_RATE,
  ).length;
  const lowAttendanceCount = filtered.filter(
    (s) => s.attendanceRate < MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.ATTENDANCE_LOW_RATE,
  ).length;
  const totalHoursLogged = Math.round(filtered.reduce((acc, curr) => acc + curr.totalStudyHours, 0) * 10) / 10;

  const shiftOptions = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(monthlySummaries.map((s) => s.shift).filter((s): s is string => Boolean(s && s.trim()))),
      ).sort((a, b) => a.localeCompare(b)),
    ],
    [monthlySummaries],
  );

  const handlePrint = () => {
    window.print();
    toast.success(tUi('toast_register_printed'), { id: 'monthly-register-print' });
  };

  return (
    <div className="space-y-5">
      <ManagerAttendanceMonthlyHistoryToolbar
        monthOptions={monthOptions}
        currentMonthId={currentMonthId}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onCustomDateChange={onCustomDateChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedShift={selectedShift}
        onSelectShift={setSelectedShift}
        shiftOptions={shiftOptions}
        onExportServerCsv={onExportServerCsv}
        isExportingServerCsv={isExportingServerCsv}
        onPrint={handlePrint}
      />

      <ManagerAttendanceMonthlyHistoryKpis
        totalEnrolled={totalEnrolled}
        avgAttendance={avgAttendance}
        highAttendanceCount={highAttendanceCount}
        lowAttendanceCount={lowAttendanceCount}
        totalHoursLogged={totalHoursLogged}
        isError={isError}
      />

      <ManagerAttendanceMonthlyHistoryRegisterTable
        filtered={filtered}
        students={students}
        onOpenStudentHistory={onOpenStudentHistory}
        selectedMonthLabel={hasCustomRange ? `${customStartDate} – ${customEndDate}` : formatMonthLabel(selectedMonth, locale)}
        selectedShift={selectedShift}
      />
    </div>
  );
}
