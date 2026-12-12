// RESPONSIBILITY: Manage live expenses loading, creation, approval/rejection mutations, and error rollback.
// DATA FLOW: AdminAccountsExpensesPage -> useAdminAccountsExpensesData -> API -> backend controller.
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  createAdminExpense,
  fetchAdminExpenses,
  updateAdminExpenseApproval,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/api/admin_accounts_expenses.api';
import { ADMIN_ACCOUNTING_EXPENSE_FIXTURES } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/config/admin_accounts_expenses.demo_data';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export function useAdminAccountsExpensesData() {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const isDemoMode = isFrontendDemoModeEnabled();
  const { branches, selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [expenses, setExpenses] = useState<AdminAccountingExpense[]>(() =>
    isDemoMode ? [...ADMIN_ACCOUNTING_EXPENSE_FIXTURES] : [],
  );
  const [backendIdsByRowId, setBackendIdsByRowId] = useState<Record<number, string>>({});

  // Effect contract: fetch live expenses when not in demo mode; cleanup prevents stale updates.
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminExpenses(selectedBranchId)
      .then((res) => {
        if (!active || !res || typeof res !== 'object') return;
        const rEnv = res as { success?: boolean; data?: unknown; message?: string };
        if (!rEnv.success) {
          toast.error(rEnv.message || 'Failed to load expenses', { id: 'admin-accounts-expenses-load-error' });
          return;
        }
        const rows = Array.isArray(rEnv.data)
          ? rEnv.data
          : rEnv.data && typeof rEnv.data === 'object' && Array.isArray((rEnv.data as { items?: unknown }).items)
            ? ((rEnv.data as { items: unknown[] }).items)
            : [];
        const idMap: Record<number, string> = {};
        const mapped: AdminAccountingExpense[] = rows.map((raw, idx) => {
          const r = raw as Record<string, unknown>;
          const rowId = typeof r.id === 'number' ? r.id : idx + 1;
          if (r.id !== undefined) idMap[rowId] = String(r.id);
          const rawMode = String(r.mode ?? r.paymentMethod ?? 'cash').toLowerCase();
          const mode: AdminAccountingExpense['mode'] =
            rawMode === 'upi' || rawMode === 'card' || rawMode === 'bank' ? rawMode : 'cash';
          const rawStatus = String(r.status ?? 'PENDING_APPROVAL').toUpperCase();
          const status: AdminAccountingExpense['status'] =
            rawStatus === 'APPROVED' || rawStatus === 'REJECTED' ? rawStatus : 'PENDING_APPROVAL';
          return {
            id: rowId,
            date: String(r.expenseDate ?? r.date ?? '').slice(0, 10),
            category: String(r.categoryName ?? r.category ?? 'Miscellaneous') as AdminAccountingExpense['category'],
            description: String(r.description ?? r.title ?? 'Expense'),
            amount: r.amountMinor !== undefined ? Number(r.amountMinor) : Number(r.amount ?? 0),
            paidBy: String(r.paidBy ?? r.createdBy ?? 'Admin'),
            mode,
            notes: String(r.notes ?? ''),
            status,
            branchName: String(r.branchName ?? branches.find((b) => b.id === r.branchId)?.name ?? selectedBranch?.name ?? '—'),
            isPettyCashRequest: Boolean(r.isPettyCashRequest ?? false),
            approvedBy: r.approvedBy ? String(r.approvedBy) : undefined,
            approvedAt: r.approvedAt ? String(r.approvedAt) : undefined,
          };
        });
        setBackendIdsByRowId(idMap);
        setExpenses(mapped);
      })
      .catch((err) => {
        if (active) {
          setExpenses([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load expenses', { id: 'admin-accounts-expenses-load-error' });
        }
      });
    return () => { active = false; };
  }, [branches, isDemoMode, selectedBranch?.name, selectedBranchId]);

  const handleAddExpense = async (newExpense: AdminAccountingExpense) => {
    setExpenses((current) => [...current, newExpense]);
    if (isDemoMode) return;
    const matchedBranch = branches.find((b) => b.name === newExpense.branchName);
    const branchId = matchedBranch?.id ?? (selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : selectedBranch?.id) ?? branches[0]?.id;
    const idempotencyKey = createIdempotencyKey();
    try {
      const modeMap: Record<string, 'CASH' | 'UPI' | 'CARD' | 'BANK'> = { cash: 'CASH', upi: 'UPI', card: 'CARD', bank: 'BANK' };
      const res = await createAdminExpense(
        {
          ...(branchId ? { branchId } : {}),
          expenseDate: newExpense.date,
          categoryName: newExpense.category,
          description: newExpense.description,
          amountMinor: Math.max(1, Math.round(newExpense.amount)),
          paidBy: newExpense.paidBy,
          mode: modeMap[newExpense.mode] ?? 'CASH',
          notes: newExpense.notes || undefined,
          isPettyCashRequest: Boolean(newExpense.isPettyCashRequest),
        },
        idempotencyKey,
      );
      if (!res.success) {
        setExpenses((current) => current.filter((item) => item.id !== newExpense.id));
        toast.error(res.message || 'Failed to save expense to server', { id: 'admin-accounts-expenses-create-error' });
        return;
      }
      if (res.data && typeof res.data === 'object' && 'id' in res.data) {
        setBackendIdsByRowId((prev) => ({ ...prev, [newExpense.id]: String((res.data as Record<string, unknown>).id) }));
      }
    } catch (err) {
      setExpenses((current) => current.filter((item) => item.id !== newExpense.id));
      toast.error(err instanceof Error ? err.message : 'Failed to save expense to server', { id: 'admin-accounts-expenses-create-error' });
    }
  };

  const handleDelete = (id: number) => {
    if (!isDemoMode) {
      toast.error(t('DELETE_BLOCKED'), { id: 'admin-accounts-expenses-delete-blocked' });
      return;
    }
    setExpenses((current) => current.filter((expense) => expense.id !== id));
    toast.info(t('DEMO_DELETED'), { id: 'admin-accounts-expenses-demo-deleted' });
  };

  const handleApproveExpense = async (expenseId: number, onSuccess: () => void) => {
    const backendId = backendIdsByRowId[expenseId] ?? String(expenseId);
    if (!isDemoMode) {
      try {
        const res = await updateAdminExpenseApproval(backendId, { status: 'APPROVED' });
        if (!res.success) {
          toast.error(res.message || 'Failed to approve expense', { id: 'admin-accounts-expenses-approve-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to approve expense', { id: 'admin-accounts-expenses-approve-error' });
        return;
      }
    }
    setExpenses((current) =>
      current.map((e) => (e.id === expenseId ? { ...e, status: 'APPROVED', approvedBy: isDemoMode ? 'Admin (Demo)' : 'Admin', approvedAt: new Date().toISOString() } : e)),
    );
    onSuccess();
    toast.success('Expense request approved and petty cash release authorized.', { id: `admin-expense-approved-${expenseId}` });
  };

  const handleRejectExpense = async (expenseId: number, reason: string, onSuccess: () => void) => {
    const backendId = backendIdsByRowId[expenseId] ?? String(expenseId);
    if (!isDemoMode) {
      try {
        const res = await updateAdminExpenseApproval(backendId, { status: 'REJECTED', rejectionReason: reason });
        if (!res.success) {
          toast.error(res.message || 'Failed to reject expense', { id: 'admin-accounts-expenses-reject-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to reject expense', { id: 'admin-accounts-expenses-reject-error' });
        return;
      }
    }
    setExpenses((current) =>
      current.map((e) => (e.id === expenseId ? { ...e, status: 'REJECTED', rejectionReason: reason, approvedBy: isDemoMode ? 'Admin (Demo)' : 'Admin', approvedAt: new Date().toISOString() } : e)),
    );
    onSuccess();
    toast.info('Expense request rejected. Manager notified.', { id: `admin-expense-rejected-${expenseId}` });
  };

  return { expenses, isDemoMode, selectedBranch, isAllBranches, handleAddExpense, handleDelete, handleApproveExpense, handleRejectExpense };
}
