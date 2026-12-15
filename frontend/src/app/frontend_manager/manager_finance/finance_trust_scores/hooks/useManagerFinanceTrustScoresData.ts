'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 trust scores -> finance_trust_scores.api -> backend.

import { fetchManagerTrustScores, type FetchManagerTrustScoresParams } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import { MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.query_keys';
import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { toast } from 'sonner';

export type { TrustScoreStudentRecord };

export interface UseManagerFinanceTrustScoresDataOptions extends FetchManagerTrustScoresParams {
  libraryId?: string;
}

/** Manages live trust score records fetching via TanStack Query v5. */
export function useManagerFinanceTrustScoresData(options: UseManagerFinanceTrustScoresDataOptions = {}) {
  const queryParams = useMemo<FetchManagerTrustScoresParams>(
    () => ({ badge: options.badge, search: options.search }),
    [options.badge, options.search],
  );
  const listKey = MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS.list(options.libraryId, queryParams);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<TrustScoreStudentRecord[]> => {
      const res = await fetchManagerTrustScores(queryParams);
      if (!res.success) {
        const msg = res.message || 'Failed to load trust scores';
        toast.error(msg, { id: 'trust-scores-load-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  return {
    students: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
