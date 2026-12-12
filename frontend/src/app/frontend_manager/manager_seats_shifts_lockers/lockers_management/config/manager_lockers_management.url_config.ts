/** Module-owned routes and source-backed API endpoints. Do not infer additional backend contracts. */
const ROOT = '/frontend_manager/manager_seats_shifts_lockers/lockers_management' as const;
export const MANAGER_LOCKERS_MANAGEMENT_ROUTES = {
  root: ROOT,
  lockers: '/frontend_manager/manager_seats_shifts_lockers/lockers_management',
  shiftManagement: '/frontend_manager/manager_seats_shifts_lockers/seats_matrix',
  seatManagement: '/frontend_manager/manager_seats_shifts_lockers/seats_matrix',
  seatMatrix: '/frontend_manager/manager_seats_shifts_lockers/seats_matrix',
  seatHistory: '/frontend_manager/manager_seats_shifts_lockers/seats_history',
  shiftMigration: '/frontend_manager/manager_seats_shifts_lockers/seats_matrix',
  lockerMatrix: '/frontend_manager/manager_seats_shifts_lockers/lockers_management',
  allocations: '/frontend_manager/manager_seats_shifts_lockers/seats_matrix',
  lockersList: '/frontend_manager/manager_seats_shifts_lockers/lockers_management',
  ASSIGN_STUDENT: '/frontend_manager/manager_members/members_new_admission',
  STUDENTS_FILTER: '/frontend_manager/manager_members/members_directory',
  STUDENTS_FILTER_BY_SMART_ID: (smartId: string) => `/frontend_manager/manager_members/members_directory?${new URLSearchParams({ smartId }).toString()}`,
} as const;

export const MANAGER_LOCKERS_MANAGEMENT_API = {
  ALLOCATIONS: '/api/v1/manager/seats/matrix/allocations',
  HISTORY: '/api/v1/manager/seats/history',
  LOCKERS: '/api/v1/manager/lockers',
  LOCKER_ALLOT: (lockerId: string) => `/api/v1/manager/lockers/${encodeURIComponent(lockerId)}/allot`,
  LOCKER_REPORT_LOST_KEY: (lockerId: string) => `/api/v1/manager/lockers/${encodeURIComponent(lockerId)}/report-lost-key`,
  LOCKER_RELEASE: (lockerId: string) => `/api/v1/manager/lockers/${encodeURIComponent(lockerId)}/release`,
  SEAT_MATRIX: '/api/v1/manager/seats/matrix',
} as const;
