'use client';
// DATA FLOW: Verified session scope -> TanStack Query v5 expenses queries -> accounts_expenses.api -> backend.

import {
  fetchManagerExpenses,
  fetchManagerExpensesBranchInfo,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.api';
import {
  MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS,
  type ManagerAccountsExpensesQueryTenantScope,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.query_keys';
import { useManagerAccountsExpensesMutations } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesMutations';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import {
  ExpensesDomainError,
  resolveExpensesErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesErrorHelpers';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

export function useManagerAccountsExpensesData(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_expenses.errors');

  const sessionScope: ManagerAccountsExpensesQueryTenantScope = useMemo(() => {
    const user = getCurrentUser('manager');
    return {
      tenantId: user?.tenantId ?? user?.libraryId ?? libraryId,
      branchId: user?.branchId ?? undefined,
      userId: user?.id ?? user?.userId,
    };
  }, [libraryId]);

  const branchQuery = useQuery({
    queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedBranchInfo(sessionScope),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerExpensesBranchInfo();
      if (!res.success) return { branchId: libraryId ?? sessionScope.branchId ?? null };
      return res.data;
    },
  });

  const listQuery = useQuery({
    queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedList(sessionScope),
    staleTime: 30_000,
    queryFn: async (): Promise<Expense[]> => {
      const res = await fetchManagerExpenses();
      if (!res.success) {
        throw new ExpensesDomainError(res.errorCode, res.statusCode);
      }
      return res.data;
    },
  });

  const liveBranchId = branchQuery.data?.branchId ?? libraryId ?? sessionScope.branchId ?? '';
  const expenses = listQuery.data ?? [];

  const mutations = useManagerAccountsExpensesMutations({
    sessionScope,
    liveBranchId,
    expenses,
  });

  const syncExpenses = useCallback(async (): Promise<void> => {
    const res = await listQuery.refetch();
    if (res.isError) {
      throw res.error;
    }
  }, [listQuery]);

  const errorMessage = listQuery.isError
    ? resolveExpensesErrorMessage(listQuery.error, tErrors)
    : null;

  return {
    expenses,
    sessionScope,
    liveBranchId,
    addExpense: mutations.addExpense,
    removeExpense: mutations.removeExpense,
    exportServerCsv: mutations.exportServerCsv,
    syncExpenses,
    isPending: listQuery.isPending,
    isLoading: listQuery.isPending,
    isFetching: listQuery.isFetching,
    isCreating: mutations.isCreating,
    isDeleting: mutations.isDeleting,
    isExportingCsv: mutations.isExportingCsv,
    error: errorMessage,
    rawError: listQuery.error,
  };
}
