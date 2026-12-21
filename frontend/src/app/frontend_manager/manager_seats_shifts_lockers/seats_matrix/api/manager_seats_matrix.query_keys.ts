export const MANAGER_SEATS_MATRIX_QUERY_KEYS = {
  all: ['manager', 'seats_shifts_lockers', 'seats_matrix'] as const,
  seatMatrix: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_matrix', 'seat-matrix', libraryId ?? 'active'] as const,
  candidates: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_matrix', 'candidates', libraryId ?? 'active'] as const,
  shifts: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_matrix', 'shifts', libraryId ?? 'active'] as const,
  seatHistoryBySeat: (seatId: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_matrix', 'seat-history', seatId] as const,
  lockerMatrix: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_matrix', 'locker-matrix', libraryId ?? 'active'] as const,
  allocations: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_matrix', 'allocations', libraryId ?? 'active'] as const,
  seatHistory: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_matrix', 'seat-history', libraryId ?? 'active'] as const,
} as const;
