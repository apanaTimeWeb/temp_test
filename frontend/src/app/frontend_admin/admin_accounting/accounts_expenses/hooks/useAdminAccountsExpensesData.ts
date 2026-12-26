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
import { ADMIN_ACCOUNTING_EXPENSE_CATEGORIES } from '@/app/frontend_admin/admin_accounting/accounts_expenses/constants/admin_accounts_expenses.constants';
import { useAdminAccountsExpensesMutations } from '@/app/frontend_admin/admin_accounting/accounts_expenses/hooks/useAdminAccountsExpensesMutations';
import type { ExpenseCategoryOption } from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import { resolveAdminAccountsExpensesErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/resolveAdminAccountsExpensesErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef } from 'react';

export function useAdminAccountsExpensesData(filters?: {
  status?: string; category?: string; search?: string; startDate?: string; endDate?: string;
}) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const { selectedBranch, isAllBranches, branches } = useAdminBranch();
  const user = getCurrentUser('admin');
  const branchId = !isAllBranches && selectedBranch?.id ? selectedBranch.id : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? user?.libraryId ?? null;
  const scope: QueryTenantScope = { libraryId, branchId: branchId ?? null, userId: user?.userId ?? null, ...(user?.role ? { role: user.role } : {}) };
  const scopeKey = buildExpensesScopeKey(scope);
  const prevScopeRef = useRef(scopeKey);
  const scopeChanged = prevScopeRef.current !== scopeKey;
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const isFiltered = Boolean((filters?.status && filters.status !== 'all') || (filters?.category && filters.category !== 'all') || filters?.search?.trim());
  const dateFilter = { startDate: filters?.startDate, endDate: filters?.endDate };

  const query = useQuery({
    queryKey: adminAccountsExpensesQueryKeys.list(scope, { status: filters?.status, category: filters?.category, search: filters?.search, ...dateFilter }),
    queryFn: () => fetchAdminExpenses({ branchId, status: filters?.status, category: filters?.category, search: filters?.search, ...dateFilter, limit: 100 }),
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });
  // Unfiltered branch+date snapshot keeps KPI totals & pending badge accurate while status/category/search filters narrow the table.
  const summaryQuery = useQuery({
    queryKey: adminAccountsExpensesQueryKeys.list(scope, dateFilter),
    queryFn: () => fetchAdminExpenses({ branchId, ...dateFilter, limit: 100 }),
    enabled: isFiltered,
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });
  const categoriesQuery = useQuery({
    queryKey: adminAccountsExpensesQueryKeys.categories(scope),
    queryFn: () => fetchAdminExpenseCategories(),
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });

  const rawCategories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const categoryColorsByName = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const c of rawCategories) if (c.name && c.color) map[c.name.toLowerCase()] = c.color;
    return map;
  }, [rawCategories]);
  const expenses = useMemo(
    () => (query.data?.expenses ?? []).map((e) => (e.categoryColor ? e : { ...e, categoryColor: categoryColorsByName[e.category.toLowerCase()] ?? null })),
    [query.data, categoryColorsByName],
  );
  const summaryExpenses = useMemo(() => (isFiltered ? (summaryQuery.data?.expenses ?? expenses) : expenses), [isFiltered, summaryQuery.data, expenses]);
  const addCategoryOptions = useMemo<ExpenseCategoryOption[]>(
    () => (rawCategories.length > 0 ? rawCategories.map((c) => ({ id: c.id, name: c.name, color: c.color })) : ADMIN_ACCOUNTING_EXPENSE_CATEGORIES.map((name) => ({ name, isDefault: true }))),
    [rawCategories],
  );
  const filterCategoryOptions = useMemo<ExpenseCategoryOption[]>(() => {
    const seen = new Set<string>();
    const out: ExpenseCategoryOption[] = [];
    for (const c of addCategoryOptions) { const k = c.name.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(c); } }
    for (const e of summaryExpenses) { const k = e.category.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push({ name: e.category, color: e.categoryColor ?? undefined }); } }
    return out;
  }, [addCategoryOptions, summaryExpenses]);
  const backendIdsByRowId = useMemo(() => query.data?.backendIdsByRowId ?? {}, [query.data]);
  const mutations = useAdminAccountsExpensesMutations({ scope, expenses, backendIdsByRowId, branches, selectedBranch });

  return {
    expenses, summaryExpenses, isFiltered, droppedRowCount: query.data?.droppedRowCount ?? 0,
    categories: rawCategories, addCategoryOptions, filterCategoryOptions, categoryColorsByName,
    isLoading: query.isLoading, isFetching: query.isFetching, isError: query.isError,
    errorMessage: query.isError
      ? resolveAdminAccountsExpensesErrorMessage(query.error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('LOAD_FAILED') })
      : t('LOAD_FAILED'),
    refetch: () => query.refetch(), selectedBranch, isAllBranches, ...mutations,
  };
}
