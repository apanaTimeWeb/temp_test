/** Module-owned routes and source-backed API endpoints. Do not infer additional backend contracts. */
const ROOT = '/frontend_manager/manager_seats_shifts_lockers/seats_matrix' as const;
export const MANAGER_SEATS_MATRIX_ROUTES = {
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

export const MANAGER_SEATS_MATRIX_API = {
  ALLOCATIONS: '/api/v1/manager/seats/matrix/allocations',
  CANDIDATES: '/api/v1/manager/seats/matrix/candidates',
  SHIFTS: '/api/v1/manager/seats/matrix/shifts',
  SEAT_HISTORY: (seatId: string) => `/api/v1/manager/seats/matrix/${encodeURIComponent(seatId)}/history`,
  SEAT_ALLOCATE: '/api/v1/manager/seats/matrix/allocate',
  SEAT_SWAP: '/api/v1/manager/seats/matrix/swap',
  SEAT_MATRIX: '/api/v1/manager/seats/matrix',
  SEAT_CREATE: '/api/v1/manager/seats/matrix',
  SEAT_UPDATE: (seatId: string) => `/api/v1/manager/seats/matrix/${encodeURIComponent(seatId)}`,
  SEAT_RELEASE: (seatId: string) => `/api/v1/manager/seats/matrix/${encodeURIComponent(seatId)}/release`,
} as const;
