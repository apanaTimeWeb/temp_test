'use client';

import {
  createAdminExpense,
  deleteAdminExpense,
  fetchAdminExpenseCategories,
  fetchAdminExpenses,
  updateAdminExpenseApproval,
  type CreateAdminExpenseInput,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.api';
import { adminAccountsExpensesQueryKeys } from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.query_keys';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

const MODE_MAP = { cash: 'CASH', upi: 'UPI', card: 'CARD', bank: 'BANK' } as const;

export function useAdminAccountsExpensesData(filters?: {
  status?: string;
  category?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const queryClient = useQueryClient();
  const { selectedBranch, isAllBranches, branches } = useAdminBranch();
  const branchId = !isAllBranches && selectedBranch?.id ? selectedBranch.id : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);

  const idempotencyKeysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((intent: string) => {
    if (!idempotencyKeysRef.current[intent]) idempotencyKeysRef.current[intent] = createIdempotencyKey();
    return idempotencyKeysRef.current[intent];
  }, []);
  const clearKey = useCallback((intent: string) => {
    delete idempotencyKeysRef.current[intent];
  }, []);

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

  const createMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: CreateAdminExpenseInput; idempotencyKey: string }) =>
      createAdminExpense(payload, idempotencyKey),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: adminAccountsExpensesQueryKeys.all(scope) }); },
  });

  const approvalMutation = useMutation({
    mutationFn: ({ backendId, body, idempotencyKey }: { backendId: string; body: { status: 'APPROVED' | 'REJECTED'; rejectionReason?: string }; idempotencyKey: string }) =>
      updateAdminExpenseApproval(backendId, body, idempotencyKey),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: adminAccountsExpensesQueryKeys.all(scope) }); },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ backendId, idempotencyKey }: { backendId: string; idempotencyKey: string }) =>
      deleteAdminExpense(backendId, idempotencyKey),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: adminAccountsExpensesQueryKeys.all(scope) }); },
  });

  const handleAddExpense = async (expense: AdminAccountingExpense): Promise<boolean> => {
    const resolvedBranchId = (branches.find((b) => b.name === expense.branchName) ?? selectedBranch ?? branches[0])?.id;
    if (!resolvedBranchId) {
      toast.error(t('BRANCH_REQUIRED_ERROR'), { id: 'admin-accounts-expenses-create-error' });
      return false;
    }
    const intent = `create:${expense.date}:${expense.description}:${expense.amount}`;
    try {
      await createMutation.mutateAsync({
        payload: {
          branchId: resolvedBranchId,
          expenseDate: expense.date,
          categoryName: expense.category,
          description: expense.description,
          amountMinor: expense.amount,
          paidBy: expense.paidBy,
          mode: MODE_MAP[expense.mode] ?? 'CASH',
          vendorName: expense.vendorName,
          notes: expense.notes,
          isPettyCashRequest: expense.isPettyCashRequest,
        },
        idempotencyKey: getKey(intent),
      });
      clearKey(intent);
      toast.success(t('CREATE_SUCCESS'), { id: 'admin-accounts-expenses-create-success' });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('CREATE_FAILED'), { id: 'admin-accounts-expenses-create-error' });
      return false;
    }
  };

  const runApproval = async (status: 'APPROVED' | 'REJECTED', expenseId: number, onSuccess: () => void, rejectionReason?: string) => {
    const target = expenses.find((e) => e.id === expenseId);
    const backendId = target?.backendId ?? backendIdsByRowId[expenseId] ?? String(expenseId);
    const intent = `${status.toLowerCase()}:${backendId}`;
    try {
      await approvalMutation.mutateAsync({
        backendId,
        body: status === 'REJECTED' ? { status, rejectionReason } : { status },
        idempotencyKey: getKey(intent),
      });
      clearKey(intent);
      onSuccess();
      if (status === 'APPROVED') toast.success(t('APPROVE_SUCCESS'), { id: `admin-expense-approved-${expenseId}` });
      else toast.info(t('REJECT_SUCCESS'), { id: `admin-expense-rejected-${expenseId}` });
    } catch (err) {
      const failKey = status === 'APPROVED' ? 'APPROVE_FAILED' : 'REJECT_FAILED';
      const toastId = status === 'APPROVED' ? 'admin-accounts-expenses-approve-error' : 'admin-accounts-expenses-reject-error';
      toast.error(err instanceof Error ? err.message : t(failKey), { id: toastId });
    }
  };

  const handleDelete = async (expenseId?: number) => {
    if (expenseId === undefined) {
      toast.info(t('DELETE_BLOCKED'), { id: 'admin-accounts-expenses-delete-blocked' });
      return;
    }
    const target = expenses.find((e) => e.id === expenseId);
    const backendId = target?.backendId ?? backendIdsByRowId[expenseId] ?? String(expenseId);
    const intent = `delete:${backendId}`;
    try {
      await deleteMutation.mutateAsync({ backendId, idempotencyKey: getKey(intent) });
      clearKey(intent);
      toast.success(t('DELETE_SUCCESS'), { id: `admin-expense-deleted-${expenseId}` });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('DELETE_FAILED'), { id: 'admin-accounts-expenses-delete-error' });
    }
  };

  return {
    expenses,
    categories: categoriesQuery.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof Error ? query.error.message : t('LOAD_FAILED'),
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
    isApprovingOrRejecting: approvalMutation.isPending || deleteMutation.isPending,
    handleAddExpense,
    handleDelete,
    handleApproveExpense: (expenseId: number, onSuccess: () => void) => runApproval('APPROVED', expenseId, onSuccess),
    handleRejectExpense: (expenseId: number, reason: string, onSuccess: () => void) => runApproval('REJECTED', expenseId, onSuccess, reason),
  };
}
