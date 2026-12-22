// RESPONSIBILITY: TanStack Query reads + delegates mutations to useAdminAccountsExpensesMutations.
'use client';

import {
  fetchAdminExpenseCategories,
  fetchAdminExpenses,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.api';
import {
  adminAccountsExpensesQueryKeys,
  buildExpensesScopeKey,
  type QueryTenantScope,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.query_keys';
import { useAdminAccountsExpensesMutations } from '@/app/frontend_admin/admin_accounting/accounts_expenses/hooks/useAdminAccountsExpensesMutations';
import { resolveAdminAccountsExpensesErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/resolveAdminAccountsExpensesErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef } from 'react';

export function useAdminAccountsExpensesData(filters?: {
  status?: string;
  category?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const { selectedBranch, isAllBranches, branches } = useAdminBranch();
  const user = getCurrentUser('admin');
  const branchId = !isAllBranches && selectedBranch?.id ? selectedBranch.id : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? user?.libraryId ?? null;
  const scope: QueryTenantScope = {
    libraryId,
    branchId: branchId ?? null,
    userId: user?.userId ?? null,
    ...(user?.role ? { role: user.role } : {}),
  };
  const scopeKey = buildExpensesScopeKey(scope);
  const prevListScopeRef = useRef(scopeKey);
  const prevCatsScopeRef = useRef(scopeKey);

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
    placeholderData: (previousData) => {
      if (prevListScopeRef.current !== scopeKey) {
        prevListScopeRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
  });

  const categoriesQuery = useQuery({
    queryKey: adminAccountsExpensesQueryKeys.categories(scope),
    queryFn: () => fetchAdminExpenseCategories(),
    placeholderData: (previousData) => {
      if (prevCatsScopeRef.current !== scopeKey) {
        prevCatsScopeRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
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
    errorMessage: query.isError
      ? resolveAdminAccountsExpensesErrorMessage(query.error, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('LOAD_FAILED'),
        })
      : t('LOAD_FAILED'),
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
    ...mutations,
  };
}
