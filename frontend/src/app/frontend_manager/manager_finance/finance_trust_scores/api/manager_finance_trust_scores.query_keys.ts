export interface ManagerFinanceTrustScoresKeyFilters {
  badge?: string;
  search?: string;
}

export const MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS = {
  all: ['manager', 'finance', 'trust_scores'] as const,
  list: (libraryId: string | undefined, filters?: ManagerFinanceTrustScoresKeyFilters) =>
    ['manager', 'finance', 'trust_scores', 'list', libraryId ?? 'active', filters ?? {}] as const,
  detail: (libraryId: string | undefined, smartId: string) =>
    ['manager', 'finance', 'trust_scores', 'detail', libraryId ?? 'active', smartId] as const,
} as const;
