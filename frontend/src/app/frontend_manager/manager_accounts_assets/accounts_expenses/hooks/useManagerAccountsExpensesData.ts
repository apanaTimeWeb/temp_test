'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 expenses & branchInfo -> accounts_expenses.api -> backend.

import {
  createManagerExpense,
  deleteManagerExpense,
  fetchManagerExpenses,
  fetchManagerExpensesBranchInfo,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.api';
import { MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.query_keys';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { formatExpensesInrRupees } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

export function useManagerAccountsExpensesData(libraryId?: string) {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);

  const branchQuery = useQuery({
    queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.branchInfo(libraryId),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerExpensesBranchInfo();
      if (!res.success) return { branchId: libraryId };
      return res.data;
    },
  });

  const listQuery = useQuery({
    queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.list(libraryId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<Expense[]> => {
      const res = await fetchManagerExpenses();
      if (!res.success) {
        const msg = res.message || 'Failed to load expenses.';
        toast.error(msg, { id: 'manager-expenses-fetch-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const liveBranchId = branchQuery.data?.branchId ?? libraryId ?? '';
  const expenses = listQuery.data ?? [];

  const addMutation = useMutation({
    mutationFn: async (vars: { newExpense: Expense; amt: number }) => {
      if (!createKeyRef.current) createKeyRef.current = createIdempotencyKey();
      const res = await createManagerExpense(
        {
          ...(liveBranchId ? { branchId: liveBranchId } : {}),
          expenseDate: vars.newExpense.date,
          categoryName: vars.newExpense.category,
          description: vars.newExpense.description,
          amountMinor: Math.max(1, Math.round(vars.newExpense.amount)),
          mode: String(vars.newExpense.mode ?? 'CASH').toUpperCase(),
          paidBy: vars.newExpense.paidBy,
          isPettyCashRequest: vars.newExpense.source === 'petty_cash',
        },
        createKeyRef.current,
      );
      if (!res.success) throw new Error(res.message || 'Failed to create expense');
      return vars;
    },
    onSuccess: async ({ newExpense, amt }) => {
      createKeyRef.current = null;
      toast.success(`Expense of ${formatExpensesInrRupees(amt)} for "${newExpense.description}" logged successfully!`, {
        id: 'manager-expenses-add-ok',
      });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.all });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (idToDelete: number) => {
      const target = expenses.find((e) => e.id === idToDelete);
      const idStr = target?.backendId ?? String(idToDelete);
      if (!deleteKeyRef.current || deleteKeyRef.current.id !== idStr) {
        deleteKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const res = await deleteManagerExpense(idStr, deleteKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to delete expense');
      return idToDelete;
    },
    onSuccess: async (idToDelete) => {
      deleteKeyRef.current = null;
      const target = expenses.find((e) => e.id === idToDelete);
      toast.info(`Deleted expense "${target?.description ?? idToDelete}"`, { id: `manager-expenses-del-${idToDelete}` });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.all });
    },
  });

  const addExpense = useCallback(
    async (newExpense: Expense, amt: number): Promise<boolean> => {
      try {
        await addMutation.mutateAsync({ newExpense, amt });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create expense', {
          id: 'manager-expenses-create-error',
        });
        return false;
      }
    },
    [addMutation],
  );

  const removeExpense = useCallback(
    async (idToDelete: number): Promise<boolean> => {
      try {
        await deleteMutation.mutateAsync(idToDelete);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete expense', {
          id: 'manager-expenses-delete-error',
        });
        return false;
      }
    },
    [deleteMutation],
  );

  const syncExpenses = useCallback(async (): Promise<void> => {
    const res = await listQuery.refetch();
    if (res.isError) {
      throw res.error;
    }
  }, [listQuery]);

  return {
    expenses,
    addExpense,
    removeExpense,
    syncExpenses,
    isLoading: listQuery.isLoading,
    isFetching: listQuery.isFetching,
    isCreating: addMutation.isPending,
    isDeleting: deleteMutation.isPending,
    error: listQuery.error instanceof Error ? listQuery.error.message : null,
  };
}
