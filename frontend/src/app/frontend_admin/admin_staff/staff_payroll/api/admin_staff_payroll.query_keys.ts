export interface AdminStaffPayrollQueryScope {
  branchId?: string;
}

export const ADMIN_STAFF_PAYROLL_QUERY_KEYS = {
  all: ['admin', 'staff_payroll'] as const,
  lists: () => [...ADMIN_STAFF_PAYROLL_QUERY_KEYS.all, 'list'] as const,
  list: (scope: AdminStaffPayrollQueryScope = {}) =>
    [
      ...ADMIN_STAFF_PAYROLL_QUERY_KEYS.lists(),
      scope.branchId ?? 'all',
    ] as const,
};
