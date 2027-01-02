'use client';
// DATA FLOW: Verified session scope -> TanStack Query v5 expenses queries -> accounts_expenses.api -> backend.

import {
  fetchManagerExpenseCategories,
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

  const sessionUser = getCurrentUser('manager');
  const sessionScope: ManagerAccountsExpensesQueryTenantScope = useMemo(() => {
    const user = getCurrentUser('manager');
    return {
      tenantId: user?.tenantId ?? user?.libraryId ?? libraryId,
      branchId: user?.branchId ?? undefined,
      userId: user?.id ?? user?.userId,
    };
  }, [libraryId]);
  const currentUserId = sessionUser?.id ?? sessionUser?.userId ?? '';
  const isAdminRole = String(sessionUser?.role ?? '').trim().toUpperCase() === 'ADMIN'
    || String(sessionUser?.role ?? '').trim().toUpperCase() === 'SUPER_ADMIN';

  const branchQuery = useQuery({
    queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedBranchInfo(sessionScope),
    staleTime: 60_000,
    queryFn: async () => {
      // U31-B02: NEVER fall back to libraryId as branchId!
      const res = await fetchManagerExpensesBranchInfo(sessionScope.branchId);
      if (!res.success) {
        throw new ExpensesDomainError(res.errorCode, res.statusCode, res.message);
      }
      return res.data;
    },
  });

  const categoriesQuery = useQuery({
    queryKey: [...MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedAll(sessionScope), 'categories'] as const,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerExpenseCategories();
      if (!res.success) {
        throw new ExpensesDomainError(res.errorCode, res.statusCode, res.message);
      }
      return res.data;
    },
  });

  const listQuery = useQuery({
    queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedList(sessionScope),
    staleTime: 30_000,
    queryFn: async (): Promise<{ items: Expense[]; isTruncated: boolean; totalCount: number }> => {
      // MGR-26.4: Paginate across pages (capped safely at 10 pages / 1000 rows) so >100 records do not silently vanish from KPIs.
      const items: Expense[] = [];
      let totalCount = 0;
      let isTruncated = false;
      for (let page = 1; page <= 10; page += 1) {
        const res = await fetchManagerExpenses({
          ...(sessionScope.branchId ? { branchId: sessionScope.branchId } : {}),
          page,
          limit: 100,
        });
        if (!res.success) {
          throw new ExpensesDomainError(res.errorCode, res.statusCode, res.message);
        }
        items.push(...res.data);
        totalCount = Math.max(totalCount, res.meta?.total ?? items.length);
        if (!res.meta?.hasNextPage || res.data.length === 0) break;
        if (page === 10 && res.meta?.hasNextPage) isTruncated = true;
      }
      return { items, isTruncated, totalCount };
    },
  });

  const liveBranchId = branchQuery.data?.branchId ?? sessionScope.branchId ?? '';
  const expenses = listQuery.data?.items ?? [];
  const isListTruncated = listQuery.data?.isTruncated ?? false;
  const totalServerCount = listQuery.data?.totalCount ?? expenses.length;
  const categories = useMemo<string[]>(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const c of categoriesQuery.data ?? []) {
      const name = c.name.trim();
      const key = name.toLowerCase();
      if (!name || seen.has(key)) continue;
      seen.add(key);
      result.push(name);
    }
    return result;
  }, [categoriesQuery.data]);

  const categoryBudgets = useMemo<Record<string, { budgetMinor: number; currency: string }>>(() => {
    const map: Record<string, { budgetMinor: number; currency: string }> = {};
    for (const c of categoriesQuery.data ?? []) {
      const key = c.name.trim().toLowerCase();
      if (!key || typeof c.budgetMinor !== 'number' || !Number.isFinite(c.budgetMinor)) continue;
      map[key] = { budgetMinor: c.budgetMinor, currency: (c.currency || 'INR').trim().toUpperCase() };
    }
    return map;
  }, [categoriesQuery.data]);

  const mutations = useManagerAccountsExpensesMutations({
    sessionScope,
    liveBranchId,
    expenses,
  });

  const syncExpenses = useCallback(async (): Promise<void> => {
    const res = await listQuery.refetch();
    if (res.isError) throw res.error;
  }, [listQuery]);

  const errorMessage = listQuery.isError
    ? resolveExpensesErrorMessage(listQuery.error, tErrors)
    : null;

  return {
    expenses,
    categories,
    categoryBudgets,
    sessionScope,
    currentUserId,
    isAdminRole,
    isListTruncated,
    totalServerCount,
    liveBranchId,
    addExpense: mutations.addExpense,
    removeExpense: mutations.removeExpense,
    exportServerCsv: mutations.exportServerCsv,
    syncExpenses,
    isPending: listQuery.isPending,
    isLoading: listQuery.isPending,
    isCategoriesPending: categoriesQuery.isPending,
    isCategoriesError: categoriesQuery.isError,
    isFetching: listQuery.isFetching,
    isError: listQuery.isError,
    isCreating: mutations.isCreating,
    isDeleting: mutations.isDeleting,
    isExportingCsv: mutations.isExportingCsv,
    error: errorMessage,
    rawError: listQuery.error,
  };
}
