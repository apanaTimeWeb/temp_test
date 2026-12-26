// RESPONSIBILITY: Idempotent create/approve/reject/delete mutations for admin_accounting / accounts_expenses.
'use client';

import {
  createAdminExpense,
  deleteAdminExpense,
  updateAdminExpenseApproval,
  type CreateAdminExpenseInput,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.api';
import {
  adminAccountsExpensesQueryKeys,
  type QueryTenantScope,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.query_keys';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { resolveAdminAccountsExpensesErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/resolveAdminAccountsExpensesErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

const MODE_MAP = { cash: 'CASH', upi: 'UPI', card: 'CARD', bank: 'BANK' } as const;

interface UseAdminAccountsExpensesMutationsParams {
  scope: QueryTenantScope;
  expenses: AdminAccountingExpense[];
  backendIdsByRowId: Record<number, string>;
  branches: ReadonlyArray<{ id: string; name: string }>;
  selectedBranch: { id: string; name: string } | null;
}

export function useAdminAccountsExpensesMutations({
  scope,
  expenses,
  backendIdsByRowId,
  branches,
  selectedBranch,
}: UseAdminAccountsExpensesMutationsParams) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const queryClient = useQueryClient();
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string, payload: unknown) => {
    const fp = `${intent}:${JSON.stringify(payload)}`;
    return (idempotencyKeysRef.current[fp] ??= createIdempotencyKey());
  }, []);
  const clearKey = useCallback((intent: string, payload: unknown) => {
    delete idempotencyKeysRef.current[`${intent}:${JSON.stringify(payload)}`];
  }, []);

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

  const resolveError = (err: unknown, generic: string) =>
    resolveAdminAccountsExpensesErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic });

  const handleAddExpense = async (expense: AdminAccountingExpense): Promise<boolean> => {
    if (createMutation.isPending) return false;
    const resolvedBranchId = (branches.find((b) => b.name === expense.branchName) ?? selectedBranch ?? branches[0])?.id;
    if (!resolvedBranchId) {
      toast.error(t('BRANCH_REQUIRED_ERROR'), { id: 'admin-accounts-expenses-create-error' });
      return false;
    }
    const payload: CreateAdminExpenseInput = {
      branchId: resolvedBranchId, expenseDate: expense.date,
      ...(expense.categoryId ? { categoryId: expense.categoryId } : {}),
      categoryName: expense.category,
      description: expense.description, amountMinor: expense.amount, paidBy: expense.paidBy,
      mode: MODE_MAP[expense.mode] ?? 'CASH', vendorName: expense.vendorName,
      notes: expense.notes, isPettyCashRequest: expense.isPettyCashRequest,
    };
    const intent = 'create';
    try {
      await createMutation.mutateAsync({ payload, idempotencyKey: getKey(intent, payload) });
      clearKey(intent, payload);
      toast.success(t('CREATE_SUCCESS'), { id: 'admin-accounts-expenses-create-success' });
      return true;
    } catch (err) {
      toast.error(resolveError(err, t('CREATE_FAILED')), { id: 'admin-accounts-expenses-create-error' });
      return false;
    }
  };

  const runApproval = async (status: 'APPROVED' | 'REJECTED', expenseId: number, onSuccess: () => void, rejectionReason?: string) => {
    if (approvalMutation.isPending || deleteMutation.isPending) return;
    const target = expenses.find((e) => e.id === expenseId);
    const backendId = target?.backendId ?? backendIdsByRowId[expenseId] ?? String(expenseId);
    const body = status === 'REJECTED' ? { status, rejectionReason } : { status };
    const intent = `${status.toLowerCase()}:${backendId}`;
    try {
      await approvalMutation.mutateAsync({ backendId, body, idempotencyKey: getKey(intent, body) });
      clearKey(intent, body);
      onSuccess();
      if (status === 'APPROVED') toast.success(t('APPROVE_SUCCESS'), { id: `admin-expense-approved-${expenseId}` });
      else toast.info(t('REJECT_SUCCESS'), { id: `admin-expense-rejected-${expenseId}` });
    } catch (err) {
      const failKey = status === 'APPROVED' ? 'APPROVE_FAILED' : 'REJECT_FAILED';
      const toastId = status === 'APPROVED' ? 'admin-accounts-expenses-approve-error' : 'admin-accounts-expenses-reject-error';
      toast.error(resolveError(err, t(failKey)), { id: toastId });
    }
  };

  const handleDelete = async (expenseId?: number): Promise<boolean> => {
    if (approvalMutation.isPending || deleteMutation.isPending) return false;
    if (expenseId === undefined) {
      toast.info(t('DELETE_BLOCKED'), { id: 'admin-accounts-expenses-delete-blocked' });
      return false;
    }
    const target = expenses.find((e) => e.id === expenseId);
    const backendId = target?.backendId ?? backendIdsByRowId[expenseId] ?? String(expenseId);
    const intent = `delete:${backendId}`;
    try {
      await deleteMutation.mutateAsync({ backendId, idempotencyKey: getKey(intent, { backendId }) });
      clearKey(intent, { backendId });
      toast.success(t('DELETE_SUCCESS'), { id: `admin-expense-deleted-${expenseId}` });
      return true;
    } catch (err) {
      toast.error(resolveError(err, t('DELETE_FAILED')), { id: 'admin-accounts-expenses-delete-error' });
      return false;
    }
  };

  return {
    isApprovingOrRejecting: approvalMutation.isPending || deleteMutation.isPending,
    handleAddExpense,
    handleDelete,
    handleApproveExpense: (expenseId: number, onSuccess: () => void) => runApproval('APPROVED', expenseId, onSuccess),
    handleRejectExpense: (expenseId: number, reason: string, onSuccess: () => void) => runApproval('REJECTED', expenseId, onSuccess, reason),
  };
}
