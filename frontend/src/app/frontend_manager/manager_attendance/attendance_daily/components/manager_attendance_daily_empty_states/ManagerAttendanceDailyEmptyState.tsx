// RESPONSIBILITY: Accessible empty-state presentation for attendance_daily.

import type { ManagerAttendanceDailyEmptyStateProps } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';

export function ManagerAttendanceDailyEmptyState({
  children,
  className = 'py-12 px-4 flex flex-col items-center justify-center text-center gap-2',
  testId = 'manager_attendance_daily-empty-state',
}: ManagerAttendanceDailyEmptyStateProps) {
  return (
    <div role="status" aria-live="polite" data-testid={testId} className={className}>
      {children}
    </div>
  );
}
