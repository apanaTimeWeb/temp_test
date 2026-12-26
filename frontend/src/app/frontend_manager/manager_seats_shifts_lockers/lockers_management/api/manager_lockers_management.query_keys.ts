export interface LockersQueryScope {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}

function scopeParts(input?: string | LockersQueryScope, branchId?: string, userId?: string) {
  if (typeof input === 'object' && input !== null) {
    return {
      lib: input.libraryId || 'active',
      br: input.branchId || 'all',
      usr: input.userId || 'anon',
    };
  }
  return { lib: input || 'active', br: branchId || 'all', usr: userId || 'anon' };
}

export const MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS = {
  all: ['manager', 'seats_shifts_lockers', 'lockers_management'] as const,
  list: (input?: string | LockersQueryScope, branchId?: string, userId?: string) => {
    const s = scopeParts(input, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'lockers_management', 'list', s.lib, s.br, s.usr] as const;
  },
  memberOptions: (input?: string | LockersQueryScope, branchId?: string, userId?: string) => {
    const s = scopeParts(input, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'lockers_management', 'member_options', s.lib, s.br, s.usr] as const;
  },
  policy: (input?: string | LockersQueryScope, branchId?: string, userId?: string) => {
    const s = scopeParts(input, branchId, userId);
    return ['manager', 'seats_shifts_lockers', 'lockers_management', 'policy', s.lib, s.br, s.usr] as const;
  },
} as const;
