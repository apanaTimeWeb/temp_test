export interface ManagerFinanceTrustScoresKeyFilters {
  badge?: string;
  search?: string;
}

export interface ManagerFinanceTrustScoresTenantScope {
  libraryId?: string;
  branchId?: string | null;
  userId?: string;
}

export const MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS = {
  all: ['manager', 'finance', 'trust_scores'] as const,
  list: (
    scopeOrLibraryId: string | ManagerFinanceTrustScoresTenantScope | undefined,
    filters?: ManagerFinanceTrustScoresKeyFilters,
  ) => {
    const scope: ManagerFinanceTrustScoresTenantScope =
      typeof scopeOrLibraryId === 'string' || scopeOrLibraryId === undefined
        ? { libraryId: scopeOrLibraryId }
        : scopeOrLibraryId;
    return [
      'manager',
      'finance',
      'trust_scores',
      'list',
      scope.libraryId ?? 'active',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
      filters ?? {},
    ] as const;
  },
  detail: (libraryId: string | undefined, smartId: string) =>
    ['manager', 'finance', 'trust_scores', 'detail', libraryId ?? 'active', smartId] as const,
} as const;
