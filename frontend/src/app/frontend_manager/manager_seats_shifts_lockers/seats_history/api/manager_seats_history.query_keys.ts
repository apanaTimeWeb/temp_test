export interface SeatHistoryQueryScope {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly userId?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
}

function scopeParts(input?: string | SeatHistoryQueryScope, branchId?: string, userId?: string) {
  if (typeof input === 'object' && input !== null) {
    return {
      lib: input.libraryId || 'active',
      br: input.branchId || 'all',
      usr: input.userId || 'anon',
      from: input.dateFrom || '',
      to: input.dateTo || '',
    };
  }
  return { lib: input || 'active', br: branchId || 'all', usr: userId || 'anon', from: '', to: '' };
}

export const MANAGER_SEATS_HISTORY_QUERY_KEYS = {
  all: ['manager', 'seats_shifts_lockers', 'seats_history'] as const,
  seatMatrix: (input?: string | SeatHistoryQueryScope, branchId?: string, userId?: string) => {
    const s = scopeParts(input, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_history', 'seat-matrix', s.lib, s.br, s.usr] as const;
  },
  lockerMatrix: (input?: string | SeatHistoryQueryScope, branchId?: string, userId?: string) => {
    const s = scopeParts(input, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_history', 'locker-matrix', s.lib, s.br, s.usr] as const;
  },
  allocations: (input?: string | SeatHistoryQueryScope, branchId?: string, userId?: string) => {
    const s = scopeParts(input, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'seats_history', 'allocations', s.lib, s.br, s.usr] as const;
  },
  seatHistory: (input?: string | SeatHistoryQueryScope, branchId?: string, userId?: string) => {
    const s = scopeParts(input, branchId, userId);
    return s.from || s.to
      ? (['manager', 'seats_shifts_lockers', 'seats_history', 'seat-history', s.lib, s.br, s.usr, s.from, s.to] as const)
      : (['manager', 'seats_shifts_lockers', 'seats_history', 'seat-history', s.lib, s.br, s.usr] as const);
  },
} as const;
