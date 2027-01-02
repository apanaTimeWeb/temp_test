'use client';
// DATA FLOW: Tenant scope (library/branch/user) -> TanStack Query v5 trust scores -> finance_trust_scores.api -> backend.

import { exportManagerTrustScoresReport, fetchManagerTrustScores, type FetchManagerTrustScoresParams } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import { MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.query_keys';
import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { downloadServerTrustScoresCsv, resolveTrustScoresErrorKey } from '@/app/frontend_manager/manager_finance/finance_trust_scores/utils/ManagerFinanceTrustScoresHelpers';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';
import { toast } from '@/lib/toast';

export type { TrustScoreStudentRecord };

const EMPTY_STUDENTS: TrustScoreStudentRecord[] = [];
const LIST_PAGE_LIMIT = 100;
const LIST_MAX_PAGES = 10;

class TrustScoresRequestError extends Error {
  constructor(message: string, readonly statusCode?: number, readonly errorCode?: string) {
    super(message);
    this.name = 'TrustScoresRequestError';
  }
}

function isActionable4xx(statusCode?: number, errorCode?: string): boolean {
  return (
    typeof statusCode === 'number' &&
    statusCode >= StatusCodes.BAD_REQUEST &&
    statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    statusCode !== StatusCodes.UNAUTHORIZED &&
    errorCode !== 'INVALID_RESPONSE_SCHEMA'
  );
}

export interface UseManagerFinanceTrustScoresDataOptions extends FetchManagerTrustScoresParams {
  libraryId?: string;
}

/** Manages paginated live trust score records and server CSV export via TanStack Query v5. */
export function useManagerFinanceTrustScoresData(options: UseManagerFinanceTrustScoresDataOptions = {}) {
  const tErrors = useTranslations('manager.manager_trust_scores.errors');
  const currentUser = getCurrentUser('manager');
  const queryParams = useMemo<FetchManagerTrustScoresParams>(
    () => ({ badge: options.badge, shift: options.shift, search: options.search }),
    [options.badge, options.shift, options.search],
  );
  const resolveSafeError = useCallback(
    (rawMessage: unknown, statusCode?: number, errorCode?: string): string => {
      const fallback = tErrors(resolveTrustScoresErrorKey(statusCode, errorCode));
      if (!isActionable4xx(statusCode, errorCode)) return fallback;
      return resolveSafeApiErrorMessage(rawMessage, statusCode, fallback);
    },
    [tErrors],
  );
  const scope = useMemo(() => ({
    libraryId: options.libraryId ?? currentUser?.libraryId ?? currentUser?.tenantId,
    branchId: currentUser?.branchId ?? null,
    userId: currentUser?.userId,
  }), [options.libraryId, currentUser?.libraryId, currentUser?.tenantId, currentUser?.branchId, currentUser?.userId]);
  const listKey = MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS.list(scope, queryParams);

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<TrustScoreStudentRecord[]> => {
      const collected: TrustScoreStudentRecord[] = [];
      for (let page = 1; page <= LIST_MAX_PAGES; page += 1) {
        let res: Awaited<ReturnType<typeof fetchManagerTrustScores>>;
        try {
          res = await fetchManagerTrustScores({ ...queryParams, page, limit: LIST_PAGE_LIMIT });
        } catch (err) {
          const statusCode = typeof err === 'object' && err !== null && 'statusCode' in err && typeof err.statusCode === 'number' ? err.statusCode : undefined;
          const errorCode = typeof err === 'object' && err !== null && 'errorCode' in err && typeof err.errorCode === 'string' ? err.errorCode : undefined;
          const rawMessage = err instanceof Error ? err.message : undefined;
          const safeMsg = resolveSafeError(rawMessage, statusCode, errorCode);
          logger.warn('Trust scores query threw an error', { isErrorInstance: err instanceof Error, statusCode, errorCode });
          toast.error(safeMsg, { id: 'trust-scores-load-error' });
          throw new TrustScoresRequestError(safeMsg, statusCode, errorCode);
        }
        if (!res.success) {
          const safeMsg = resolveSafeError(res.message, res.statusCode, res.errorCode);
          logger.warn('Failed to fetch manager trust scores', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
          toast.error(safeMsg, { id: 'trust-scores-load-error' });
          throw new TrustScoresRequestError(safeMsg, res.statusCode, res.errorCode);
        }
        collected.push(...res.data);
        const totalPages = res.meta?.totalPages;
        if (res.data.length < LIST_PAGE_LIMIT || (typeof totalPages === 'number' && page >= totalPages)) break;
      }
      return collected;
    },
  });

  const exportTrustScoresCsvReport = useCallback(async (params?: FetchManagerTrustScoresParams): Promise<boolean> => {
    try {
      const res = await exportManagerTrustScoresReport(params);
      if (!res.success) {
        const safeMsg = resolveSafeError(res.message, res.statusCode, res.errorCode);
        toast.error(safeMsg, { id: 'trust-scores-export-error' });
        return false;
      }
      downloadServerTrustScoresCsv(res.data.filename, res.data.csv);
      return true;
    } catch (err) {
      const statusCode = typeof err === 'object' && err !== null && 'statusCode' in err && typeof err.statusCode === 'number' ? err.statusCode : undefined;
      const errorCode = typeof err === 'object' && err !== null && 'errorCode' in err && typeof err.errorCode === 'string' ? err.errorCode : undefined;
      const rawMessage = err instanceof Error ? err.message : undefined;
      const safeMsg = resolveSafeError(rawMessage, statusCode, errorCode);
      logger.warn('Trust scores CSV export threw an error', { isErrorInstance: err instanceof Error, statusCode, errorCode });
      toast.error(safeMsg, { id: 'trust-scores-export-error' });
      return false;
    }
  }, [resolveSafeError]);

  return {
    students: query.data ?? EMPTY_STUDENTS,
    exportTrustScoresCsvReport,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.isError ? (query.error instanceof TrustScoresRequestError ? query.error.message : tErrors('LOAD_FAILED')) : null,
    refetch: query.refetch,
  };
}
