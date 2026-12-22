// RESPONSIBILITY: Session-scoped TanStack Query v5 key factory for manager accounts_seat_gap_report.
export interface ManagerAccountsSeatGapQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

const BASE_KEY = ['manager', 'accounts_assets', 'seat_gap_report'] as const;

export const MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS = {
  all: BASE_KEY,
  scopedAll: (scope: ManagerAccountsSeatGapQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
    ] as const,
  scopedList: (scope: ManagerAccountsSeatGapQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
      'list',
    ] as const,
  scopedEnquiries: (scope: ManagerAccountsSeatGapQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
      'enquiries',
    ] as const,
  list: (libraryId: string | undefined) =>
    [...BASE_KEY, 'list', libraryId ?? 'active'] as const,
  enquiries: (libraryId: string | undefined) =>
    [...BASE_KEY, 'enquiries', libraryId ?? 'active'] as const,
} as const;
