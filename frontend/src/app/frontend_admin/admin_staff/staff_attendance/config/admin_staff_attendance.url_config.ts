import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';

export const ADMIN_STAFF_ATTENDANCE_ROUTES = {
  INDEX: ADMIN_ROUTES.STAFF_ATTENDANCE,
} as const;

export const ADMIN_STAFF_ATTENDANCE_API = {
  LIST: '/api/v1/admin/staff_attendance',
  MARK: '/api/v1/admin/staff_attendance',
  ROSTER: '/api/v1/admin/staff_attendance/roster',
  CREATE_ROSTER: '/api/v1/admin/staff_attendance/roster',
  REGULARIZE: '/api/v1/admin/staff_attendance/regularize',
  LEAVES: '/api/v1/admin/staff_attendance/leaves',
  CREATE_LEAVE: '/api/v1/admin/staff_attendance/leaves',
  LEAVE_DECISION: (leaveId: string) => `/api/v1/admin/staff_attendance/leaves/${encodeURIComponent(leaveId)}/decision`,
} as const;

export const ADMIN_STAFF_SHIFTS = [
  { id: 'shift-morning', name: 'Morning Shift', timing: '07:00 AM - 03:00 PM', code: 'MORNING' },
  { id: 'shift-evening', name: 'Evening Shift', timing: '03:00 PM - 11:00 PM', code: 'EVENING' },
  { id: 'shift-night', name: 'Night Shift', timing: '11:00 PM - 07:00 AM', code: 'NIGHT' },
] as const;

export const ATTENDANCE_STATUS_VARIANTS = {
  PRESENT: 'bg-success-bg text-success-text border-success-border',
  LATE: 'bg-warning-bg text-warning-text border-warning-border',
  ABSENT: 'bg-danger-bg text-danger-text border-danger-border',
  ON_LEAVE: 'bg-info-bg text-info-text border-info-bg',
} as const;
