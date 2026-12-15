'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 renewals list -> finance_renewals.api -> backend.

import { fetchManagerRenewals, type FetchManagerRenewalsParams } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { MANAGER_FINANCE_RENEWALS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.query_keys';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, type SetStateAction } from 'react';
import { toast } from 'sonner';

export type { RenewalListRecord };

export interface UseManagerFinanceRenewalsDataOptions extends FetchManagerRenewalsParams {
  libraryId?: string;
}

/** Manages live renewals list fetching via TanStack Query v5. */
export function useManagerFinanceRenewalsData(options: UseManagerFinanceRenewalsDataOptions = {}) {
  const queryClient = useQueryClient();

  const queryParams = useMemo<FetchManagerRenewalsParams>(
    () => ({ filter: options.filter, search: options.search }),
    [options.filter, options.search],
  );
  const listKey = MANAGER_FINANCE_RENEWALS_QUERY_KEYS.list(options.libraryId, queryParams);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<RenewalListRecord[]> => {
      const res = await fetchManagerRenewals(queryParams);
      if (!res.success) {
        const msg = res.message || 'Failed to load renewals';
        toast.error(msg, { id: 'renewals-load-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const renewalsList = query.data ?? [];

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
    renewalsList,
    setRenewalsList,
    refreshRenewals,
    refetch: query.refetch,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error.message : null,
  };
}
