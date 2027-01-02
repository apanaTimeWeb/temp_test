'use client';

// DATA FLOW: Tenant scope (library/branch/user) -> TanStack Query v5 renewals list -> finance_renewals.api -> backend.

import { fetchManagerRenewals, type FetchManagerRenewalsParams } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { MANAGER_FINANCE_RENEWALS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.query_keys';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';
import { resolveRenewalsErrorKey, type RenewalsErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsFormatting';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, type SetStateAction } from 'react';
import { toast } from '@/lib/toast';

export type { RenewalListRecord };

export interface UseManagerFinanceRenewalsDataOptions extends FetchManagerRenewalsParams {
  libraryId?: string;
  branchId?: string | null;
  userId?: string;
}

const EMPTY_RENEWALS: RenewalListRecord[] = [];

class RenewalsLoadError extends Error {
  constructor(public readonly code: RenewalsErrorMessageKey, public readonly serverMessage?: string, public readonly statusCode?: number) {
    super(serverMessage || code);
    this.name = 'RenewalsLoadError';
  }
}

const LIST_PAGE_LIMIT = 100;
const LIST_MAX_PAGES = 10;
const DEFAULT_DAYS_AHEAD = 365;

/** Manages live paginated renewals list fetching via TanStack Query v5 with full tenant/branch/user cache scope. */
export function useManagerFinanceRenewalsData(options: UseManagerFinanceRenewalsDataOptions = {}) {
  const tErrors = useTranslations('manager.manager_renewals.errors');
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser('manager');

  const queryParams = useMemo<FetchManagerRenewalsParams>(
    () => ({ filter: options.filter, search: options.search, daysAhead: options.daysAhead ?? DEFAULT_DAYS_AHEAD }),
    [options.filter, options.search, options.daysAhead],
  );
  const scope = useMemo(
    () => ({
      libraryId: options.libraryId ?? currentUser?.libraryId ?? currentUser?.tenantId,
      branchId: options.branchId ?? currentUser?.branchId ?? null,
      userId: options.userId ?? currentUser?.userId,
    }),
    [options.libraryId, options.branchId, options.userId, currentUser?.libraryId, currentUser?.tenantId, currentUser?.branchId, currentUser?.userId],
  );
  const listKey = MANAGER_FINANCE_RENEWALS_QUERY_KEYS.list(scope, queryParams);

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<RenewalListRecord[]> => {
      const collected: RenewalListRecord[] = [];
      for (let page = 1; page <= LIST_MAX_PAGES; page += 1) {
        const res = await fetchManagerRenewals({ ...queryParams, page, limit: LIST_PAGE_LIMIT });
        if (!res.success) {
          logger.warn('manager_renewals.list_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
          const key = resolveRenewalsErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED');
          const fallback = tErrors(key);
          const msg = res.statusCode >= StatusCodes.BAD_REQUEST && res.statusCode < StatusCodes.INTERNAL_SERVER_ERROR && res.statusCode !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA'
            ? resolveSafeApiErrorMessage(res.message, res.statusCode, fallback)
            : fallback;
          toast.error(msg, { id: 'renewals-load-error' });
          throw new RenewalsLoadError(key, msg, res.statusCode);
        }
        collected.push(...res.data);
        const totalPages = res.meta?.totalPages;
        if (res.data.length < LIST_PAGE_LIMIT || (typeof totalPages === 'number' && page >= totalPages)) break;
      }
      return collected;
    },
  });

  const setRenewalsList = useCallback(
    (updater: SetStateAction<RenewalListRecord[]>) => {
      queryClient.setQueryData<RenewalListRecord[]>(listKey, (prev = []) =>
        typeof updater === 'function' ? updater(prev) : updater,
      );
    },
    [listKey, queryClient],
  );

  const refreshRenewals = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_RENEWALS_QUERY_KEYS.all });
  }, [queryClient]);

  return {
    renewalsList: query.data ?? EMPTY_RENEWALS,
    setRenewalsList,
    refreshRenewals,
    refetch: query.refetch,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    error: query.error
      ? query.error instanceof RenewalsLoadError
        ? resolveSafeApiErrorMessage(query.error.serverMessage, query.error.statusCode, tErrors(query.error.code))
        : tErrors('LOAD_FAILED')
      : null,
  };
}
