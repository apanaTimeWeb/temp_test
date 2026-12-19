// RESPONSIBILITY: TanStack Query reads + delegates mutations to useAdminAccountsExpensesMutations.
'use client';

import {
  fetchAdminExpenseCategories,
  fetchAdminExpenses,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.api';
import { adminAccountsExpensesQueryKeys } from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.query_keys';
import { useAdminAccountsExpensesMutations } from '@/app/frontend_admin/admin_accounting/accounts_expenses/hooks/useAdminAccountsExpensesMutations';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export function useAdminAccountsExpensesData(filters?: {
  status?: string;
  category?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const { selectedBranch, isAllBranches, branches } = useAdminBranch();
  const branchId = !isAllBranches && selectedBranch?.id ? selectedBranch.id : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);

  const query = useQuery({
    queryKey: adminAccountsExpensesQueryKeys.list(scope, {
      status: filters?.status,
      category: filters?.category,
      search: filters?.search,
      startDate: filters?.startDate,
      endDate: filters?.endDate,
    }),
    queryFn: () =>
      fetchAdminExpenses({
        branchId,
        status: filters?.status,
        category: filters?.category,
        search: filters?.search,
        startDate: filters?.startDate,
        endDate: filters?.endDate,
        limit: 100,
      }),
    placeholderData: keepPreviousData,
  });

  const categoriesQuery = useQuery({
    queryKey: adminAccountsExpensesQueryKeys.categories(scope),
    queryFn: () => fetchAdminExpenseCategories(),
    placeholderData: keepPreviousData,
  });

  const expenses = useMemo(() => query.data?.expenses ?? [], [query.data]);
  const backendIdsByRowId = useMemo(() => query.data?.backendIdsByRowId ?? {}, [query.data]);

  const mutations = useAdminAccountsExpensesMutations({
    scope,
    expenses,
    backendIdsByRowId,
    branches,
    selectedBranch,
  });

  return {
    expenses,
    categories: categoriesQuery.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof ApiResponseError ? query.error.message : t('LOAD_FAILED'),
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
    ...mutations,
  };
}
