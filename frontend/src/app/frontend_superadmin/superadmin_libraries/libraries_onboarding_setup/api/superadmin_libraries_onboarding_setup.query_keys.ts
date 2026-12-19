// RESPONSIBILITY: Canonical session-scoped TanStack Query key factory for libraries onboarding setup.
export interface OnboardingSetupQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_libraries', 'libraries_onboarding_setup'] as const;

export const SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (scope: OnboardingSetupQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedDetail: (scope: OnboardingSetupQueryScope, libraryId: string) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'detail', libraryId] as const,
} as const;
