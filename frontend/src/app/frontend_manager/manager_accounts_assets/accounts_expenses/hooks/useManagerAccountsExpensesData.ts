'use client';
// DATA FLOW: accounts_expenses page -> this hook -> accounts_expenses.api -> backend; normalizes expenses and reconciles mutations authoritatively.

import {
  createManagerExpense,
  deleteManagerExpense,
  fetchManagerExpenses,
  fetchManagerExpensesBranchInfo,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.api';
import { MANAGER_ACCOUNTING_SAMPLE_EXPENSES as MOCK } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/ManagerAccountsExpensesDemoRepository';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { buildInitialDemoExpenses, formatExpensesInrRupees } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesHelpers';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

function normalizeExpenses(data: unknown): Expense[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return (rows as Array<Record<string, unknown>>).map((r, idx) => ({
    id: typeof r.id === 'number' ? r.id : idx + 1,
    date: String(r.expenseDate ?? r.date ?? '').slice(0, 10),
    category: String(r.categoryName ?? r.category ?? 'Other'),
    description: String(r.description ?? ''),
    amount: Number(r.amountMinor ?? r.amount ?? 0),
    paidBy: String(r.paidBy ?? 'Manager'),
    mode: String(r.mode ?? 'CASH').toLowerCase() as Expense['mode'],
    notes: String(r.notes ?? ''),
    source: r.source === 'bank_direct' ? 'bank_direct' : 'petty_cash',
  }));
}

export function useManagerAccountsExpensesData(isDemoMode: boolean) {
  const initialExpenses: Expense[] = useMemo(() => (isDemoMode ? buildInitialDemoExpenses(MOCK as Expense[]) : []), [isDemoMode]);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [liveBranchId, setLiveBranchId] = useState<string>('');

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerExpensesBranchInfo()
      .then((res) => {
        const bObj = (res?.data && typeof res.data === 'object' ? res.data : res) as { branchId?: string };
        if (active && bObj?.branchId) setLiveBranchId(bObj.branchId);
      })
      .catch(() => undefined);

    void fetchManagerExpenses()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load expenses.', { id: 'manager-expenses-fetch-error' });
          return;
        }
        setExpenses(normalizeExpenses(res.data));
      })
      .catch((err) => {
        if (active) {
          setExpenses([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load expenses.', { id: 'manager-expenses-fetch-error' });
        }
      });

    return () => { active = false; };
  }, [isDemoMode]);

  const addExpense = useCallback(async (newExpense: Expense, amt: number) => {
    if (!isDemoMode) {
      try {
        const branchId = liveBranchId || (typeof window !== 'undefined' ? (localStorage.getItem('manager_selected_branch') || '') : '');
        const res = await createManagerExpense({
          ...(branchId ? { branchId } : {}),
          expenseDate: newExpense.date,
          categoryName: newExpense.category,
          description: newExpense.description,
          amountMinor: Math.max(1, Math.round(newExpense.amount)),
          mode: String(newExpense.mode ?? 'CASH').toUpperCase(),
          paidBy: newExpense.paidBy,
        });
        if (!res.success) {
          toast.error(res.message || 'Failed to create expense', { id: 'manager-expenses-create-error' });
          return;
        }
        const createdId = res.data && typeof res.data === 'object' && 'id' in res.data ? Number((res.data as Record<string, unknown>).id) || newExpense.id : newExpense.id;
        setExpenses((prev) => [{ ...newExpense, id: createdId }, ...prev]);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create expense', { id: 'manager-expenses-create-error' });
        return;
      }
    } else {
      setExpenses((prev) => [newExpense, ...prev]);
    }
    toast.success(`Expense of ${formatExpensesInrRupees(amt)} for "${newExpense.description}" logged successfully!`, {
      id: 'manager-expenses-add-ok',
    });
  }, [isDemoMode, liveBranchId]);

  const removeExpense = useCallback(async (idToDelete: number): Promise<boolean> => {
    const target = expenses.find((e) => e.id === idToDelete);
    if (!isDemoMode) {
      try {
        const res = await deleteManagerExpense(String(idToDelete));
        if (!res.success) {
          toast.error(res.message || 'Failed to delete expense', { id: 'manager-expenses-delete-error' });
          return false;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete expense', { id: 'manager-expenses-delete-error' });
        return false;
      }
    }
    setExpenses((prev) => prev.filter((e) => e.id !== idToDelete));
    toast.success(`Expense voucher for "${target?.description || idToDelete}" deleted successfully.`, {
      id: `manager-expenses-del-${idToDelete}`,
    });
    return true;
  }, [expenses, isDemoMode]);

  return { expenses, addExpense, removeExpense };
}
