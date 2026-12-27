export interface AdminStaffPayrollQueryScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export function buildStaffPayrollScopeKey(scope: AdminStaffPayrollQueryScope = {}): string {
  return [
    scope.role ?? 'admin',
    scope.libraryId ?? '',
    scope.branchId ?? 'all',
    scope.userId ?? '',
  ].join('|');
}

export const ADMIN_STAFF_PAYROLL_QUERY_KEYS = {
  all: ['admin', 'staff_payroll'] as const,
  lists: () => [...ADMIN_STAFF_PAYROLL_QUERY_KEYS.all, 'list'] as const,
  staffOptions: (branchId?: string | null) =>
    [...ADMIN_STAFF_PAYROLL_QUERY_KEYS.all, 'staff-options', branchId ?? 'all'] as const,
  list: (scope: AdminStaffPayrollQueryScope = {}) =>
    [
      ...ADMIN_STAFF_PAYROLL_QUERY_KEYS.lists(),
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? 'all',
        userId: scope.userId ?? null,
      },
    ] as const,
};
