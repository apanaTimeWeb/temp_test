export const MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS = {
  all: ['manager', 'seats_shifts_lockers', 'lockers_management'] as const,
  list: (libraryId: string | undefined) =>
    ['manager', 'seats_shifts_lockers', 'lockers_management', 'list', libraryId ?? 'active'] as const,
  memberOptions: (libraryId: string | undefined) =>
    ['manager', 'seats_shifts_lockers', 'lockers_management', 'member_options', libraryId ?? 'active'] as const,
  policy: (libraryId: string | undefined) =>
    ['manager', 'seats_shifts_lockers', 'lockers_management', 'policy', libraryId ?? 'active'] as const,
} as const;
