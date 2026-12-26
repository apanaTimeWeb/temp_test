export interface SeatMatrixQueryScope {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}

function normalizeScopeParts(libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) {
  if (typeof libraryIdOrScope === 'object' && libraryIdOrScope !== null) {
    return {
      lib: libraryIdOrScope.libraryId || 'active',
      br: libraryIdOrScope.branchId || 'all',
      usr: libraryIdOrScope.userId || 'anon',
    };
  }
  return {
    lib: libraryIdOrScope || 'active',
    br: branchId || 'all',
    usr: userId || 'anon',
  };
}

export const MANAGER_SEATS_MATRIX_QUERY_KEYS = {
  all: ['manager', 'seats_shifts_lockers', 'seats_matrix'] as const,
  seatMatrix: (libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) => {
    const s = normalizeScopeParts(libraryIdOrScope, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_matrix', 'seat-matrix', s.lib, s.br, s.usr] as const;
  },
  candidates: (libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) => {
    const s = normalizeScopeParts(libraryIdOrScope, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_matrix', 'candidates', s.lib, s.br, s.usr] as const;
  },
  shifts: (libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) => {
    const s = normalizeScopeParts(libraryIdOrScope, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_matrix', 'shifts', s.lib, s.br, s.usr] as const;
  },
  seatHistoryBySeat: (seatId: string, libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) => {
    const s = normalizeScopeParts(libraryIdOrScope, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_matrix', 'seat-history', s.lib, s.br, s.usr, seatId] as const;
  },
  lockerMatrix: (libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) => {
    const s = normalizeScopeParts(libraryIdOrScope, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_matrix', 'locker-matrix', s.lib, s.br, s.usr] as const;
  },
  allocations: (libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) => {
    const s = normalizeScopeParts(libraryIdOrScope, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_matrix', 'allocations', s.lib, s.br, s.usr] as const;
  },
  seatHistory: (libraryIdOrScope?: string | SeatMatrixQueryScope, branchId?: string, userId?: string) => {
    const s = normalizeScopeParts(libraryIdOrScope, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_matrix', 'seat-history', s.lib, s.br, s.usr] as const;
  },
} as const;
