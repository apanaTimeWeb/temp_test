'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 trust scores -> finance_trust_scores.api -> backend.

import { fetchManagerTrustScores, type FetchManagerTrustScoresParams } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import { MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.query_keys';
import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { logger } from '@/lib/logger';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from 'sonner';

export type { TrustScoreStudentRecord };

export interface UseManagerFinanceTrustScoresDataOptions extends FetchManagerTrustScoresParams {
  libraryId?: string;
}

/** Manages live trust score records fetching via TanStack Query v5. */
export function useManagerFinanceTrustScoresData(options: UseManagerFinanceTrustScoresDataOptions = {}) {
  const tErrors = useTranslations('manager.manager_trust_scores.errors');
  const queryParams = useMemo<FetchManagerTrustScoresParams>(
    () => ({ badge: options.badge, search: options.search }),
    [options.badge, options.search],
  );
  const listKey = MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS.list(options.libraryId, queryParams);

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<TrustScoreStudentRecord[]> => {
      const safeMsg = tErrors('LOAD_FAILED');
      let res: Awaited<ReturnType<typeof fetchManagerTrustScores>>;
      try {
        res = await fetchManagerTrustScores(queryParams);
      } catch (err) {
        logger.warn('Trust scores query threw an error', { isErrorInstance: err instanceof Error });
        toast.error(safeMsg, { id: 'trust-scores-load-error' });
        throw new Error(safeMsg);
      }
      if (!res.success) {
        logger.warn('Failed to fetch manager trust scores', {
          errorCode: res.errorCode,
          statusCode: res.statusCode,
          requestId: res.requestId,
        });
        toast.error(safeMsg, { id: 'trust-scores-load-error' });
        throw new Error(safeMsg);
      }
      return res.data;
    },
  });

  return {
    students: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.isError ? tErrors('LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}
