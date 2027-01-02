'use client';
// RESPONSIBILITY: Idempotent create, delete, and server CSV export mutations for accounts_expenses.
import {
  createManagerExpense,
  deleteManagerExpense,
  exportManagerExpensesReport,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.api';
import {
  MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS,
  type ManagerAccountsExpensesQueryTenantScope,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.query_keys';
import { useManagerExpensesCurrencyFormatter } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/ManagerAccountsExpensesFormattingHook';
import type {
  CreateManagerExpensePayload,
  Expense,
  ManagerExpensesListQueryParams,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { ExpensesDomainError, resolveExpensesErrorMessage } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesErrorHelpers';
import { downloadServerExpensesCsv } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

interface Params {
  sessionScope: ManagerAccountsExpensesQueryTenantScope;
  liveBranchId: string;
  expenses: readonly Expense[];
}

function toCreatePayload(expense: Expense, branchId: string): CreateManagerExpensePayload {
  return {
    ...(branchId ? { branchId } : {}),
    expenseDate: expense.date,
    categoryName: expense.category,
    description: expense.description,
    amountMinor: Math.max(1, Math.round(expense.amount)),
    mode: String(expense.mode ?? 'cash').toUpperCase(),
    ...(expense.paidBy.trim() ? { paidBy: expense.paidBy.trim() } : {}),
    ...(expense.voucherNo?.trim() ? { voucherNo: expense.voucherNo.trim() } : {}),
    ...(expense.vendorName?.trim() ? { vendorName: expense.vendorName.trim() } : {}),
    ...(expense.receiptUrl?.trim() ? { receiptUrl: expense.receiptUrl.trim() } : {}),
    ...(expense.notes?.trim() ? { notes: expense.notes.trim() } : {}),
    isPettyCashRequest: expense.source === 'petty_cash',
  };
}

export function useManagerAccountsExpensesMutations({ sessionScope, liveBranchId, expenses }: Params) {
  const queryClient = useQueryClient();
  const tUi = useTranslations('manager.manager_expenses.ui');
  const tErrors = useTranslations('manager.manager_expenses.errors');
  const formatCurrency = useManagerExpensesCurrencyFormatter();
  const createKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ id: string; key: string } | null>(null);

  const addMutation = useMutation({
    mutationFn: async (newExpense: Expense) => {
      const payload = toCreatePayload(newExpense, liveBranchId);
      const fingerprint = JSON.stringify(payload);
      if (!createKeyRef.current || createKeyRef.current.fingerprint !== fingerprint) {
        createKeyRef.current = { fingerprint, key: createIdempotencyKey() };
      }
      const res = await createManagerExpense(payload, createKeyRef.current.key);
      if (!res.success) throw new ExpensesDomainError(res.errorCode, res.statusCode, res.message);
      return res.data;
    },
    onSuccess: async (saved) => {
      createKeyRef.current = null;
      toast.success(
        tUi('toast_expense_created', { amount: formatCurrency(saved.amount), description: saved.description }),
        { id: 'manager-expenses-add-ok' },
      );
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedAll(sessionScope) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (target: Expense) => {
      const idStr = target.backendId ?? String(target.id);
      if (!deleteKeyRef.current || deleteKeyRef.current.id !== idStr) {
        deleteKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const res = await deleteManagerExpense(idStr, deleteKeyRef.current.key);
      if (!res.success) throw new ExpensesDomainError(res.errorCode, res.statusCode, res.message);
      return target;
    },
    onSuccess: async (target) => {
      deleteKeyRef.current = null;
      toast.info(tUi('toast_expense_deleted', { description: target.description }), {
        id: `manager-expenses-del-${target.backendId ?? target.id}`,
      });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedAll(sessionScope) });
    },
  });

  const exportCsvMutation = useMutation({
    mutationFn: async (filters?: ManagerExpensesListQueryParams) => {
      const res = await exportManagerExpensesReport({
        ...(liveBranchId ? { branchId: liveBranchId } : {}),
        ...(filters ?? {}),
      });
      if (!res.success) throw new ExpensesDomainError(res.errorCode, res.statusCode, res.message);
      downloadServerExpensesCsv(res.data.filename, res.data.csv);
      return res.data;
    },
    onSuccess: (exported) => {
    if (exported.truncated) {
      toast.warning(`${tUi('toast_server_csv_exported', { count: exported.count })} (${exported.count}/${exported.totalMatching ?? exported.count})`, { id: 'manager-expenses-export-server-csv' });
      return;
    }
    toast.success(tUi('toast_server_csv_exported', { count: exported.count }), { id: 'manager-expenses-export-server-csv' });
    },
    onError: (err) => {
      toast.error(resolveExpensesErrorMessage(err, tErrors), { id: 'manager-expenses-export-server-csv-error' });
    },
  });

  const addExpense = useCallback(async (newExpense: Expense): Promise<boolean> => {
    try { await addMutation.mutateAsync(newExpense); return true; } catch (err) {
      toast.error(resolveExpensesErrorMessage(err, tErrors), { id: 'manager-expenses-create-error' }); return false;
    }
  }, [addMutation, tErrors]);

  const removeExpense = useCallback(async (target: Expense | number): Promise<boolean> => {
    const resolved = typeof target === 'number' ? expenses.find((e) => e.id === target) : target;
    if (!resolved) return false;
    try { await deleteMutation.mutateAsync(resolved); return true; } catch (err) {
      toast.error(resolveExpensesErrorMessage(err, tErrors), { id: 'manager-expenses-delete-error' }); return false;
    }
  }, [deleteMutation, expenses, tErrors]);

  const exportServerCsv = useCallback(async (filters?: ManagerExpensesListQueryParams): Promise<boolean> => {
    try { await exportCsvMutation.mutateAsync(filters); return true; } catch { return false; }
  }, [exportCsvMutation]);

  return { addExpense, removeExpense, exportServerCsv, isCreating: addMutation.isPending, isDeleting: deleteMutation.isPending, isExportingCsv: exportCsvMutation.isPending };
}
