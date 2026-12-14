export const MANAGER_SEATS_HISTORY_QUERY_KEYS = {
  all: ['manager', 'seats_shifts_lockers', 'seats_history'] as const,
  seatMatrix: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_history', 'seat-matrix', libraryId ?? 'active'] as const,
  lockerMatrix: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_history', 'locker-matrix', libraryId ?? 'active'] as const,
  allocations: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_history', 'allocations', libraryId ?? 'active'] as const,
  seatHistory: (libraryId?: string) =>
    ['manager', 'seats_shifts_lockers', 'seats_history', 'seat-history', libraryId ?? 'active'] as const,
} as const;
