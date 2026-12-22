// RESPONSIBILITY: Session-scoped query key registry for superadmin_features/features_overview.

export interface FeaturesOverviewQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin_features_overview'] as const;

export const SUPERADMIN_FEATURES_OVERVIEW_QUERY_KEYS = {
  all: BASE,
  scopedAll: (scope: FeaturesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedStates: (scope: FeaturesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'states'] as const,
  scopedOverrides: (scope: FeaturesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'overrides'] as const,
  scopedTenants: (scope: FeaturesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'tenants'] as const,
} as const;
