'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 trust scores -> finance_trust_scores.api -> backend.

import { fetchManagerTrustScores, type FetchManagerTrustScoresParams } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import { MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.query_keys';
import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { resolveTrustScoresErrorKey } from '@/app/frontend_manager/manager_finance/finance_trust_scores/utils/ManagerFinanceTrustScoresHelpers';
import { logger } from '@/lib/logger';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from 'sonner';

export type { TrustScoreStudentRecord };

const EMPTY_STUDENTS: TrustScoreStudentRecord[] = [];

class TrustScoresRequestError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'TrustScoresRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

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
      let res: Awaited<ReturnType<typeof fetchManagerTrustScores>>;
      try {
        res = await fetchManagerTrustScores(queryParams);
      } catch (err) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err && typeof err.statusCode === 'number'
            ? err.statusCode
            : undefined;
        const errorCode =
          typeof err === 'object' && err !== null && 'errorCode' in err && typeof err.errorCode === 'string'
            ? err.errorCode
            : undefined;
        const safeMsg = tErrors(resolveTrustScoresErrorKey(statusCode, errorCode));
        logger.warn('Trust scores query threw an error', { isErrorInstance: err instanceof Error, statusCode, errorCode });
        toast.error(safeMsg, { id: 'trust-scores-load-error' });
        throw new TrustScoresRequestError(safeMsg, statusCode, errorCode);
      }
      if (!res.success) {
        const safeMsg = tErrors(resolveTrustScoresErrorKey(res.statusCode, res.errorCode));
        logger.warn('Failed to fetch manager trust scores', {
          errorCode: res.errorCode,
          statusCode: res.statusCode,
          requestId: res.requestId,
        });
        toast.error(safeMsg, { id: 'trust-scores-load-error' });
        throw new TrustScoresRequestError(safeMsg, res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  const errorMessage = query.isError
    ? query.error instanceof TrustScoresRequestError
      ? query.error.message
      : tErrors('LOAD_FAILED')
    : null;

  return {
    students: query.data ?? EMPTY_STUDENTS,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: errorMessage,
    refetch: query.refetch,
  };
}
