// RESPONSIBILITY: Manage live expenses loading, creation, approval/rejection mutations, and error rollback.
// DATA FLOW: AdminAccountsExpensesPage -> useAdminAccountsExpensesData -> API -> backend controller.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  createAdminExpense,
  fetchAdminExpenses,
  updateAdminExpenseApproval,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/api/admin_accounts_expenses.api';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounts_assets/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';

export function useAdminAccountsExpensesData() {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const { branches, selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [expenses, setExpenses] = useState<AdminAccountingExpense[]>([]);
  const [backendIdsByRowId, setBackendIdsByRowId] = useState<Record<number, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);

  const loadExpenses = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true); setIsError(false); setErrorMessage(null);
    try {
      const res = await fetchAdminExpenses(selectedBranchId);
      if (isMounted && !isMounted()) return;
      const rEnv = (res && typeof res === 'object' ? res : {}) as { success?: boolean; data?: unknown; message?: string };
      if (!rEnv.success) {
        const msg = rEnv.message || 'Failed to load expenses';
        setIsError(true); setErrorMessage(msg); toast.error(msg, { id: 'admin-accounts-expenses-load-error' }); return;
      }
      const rows = Array.isArray(rEnv.data) ? rEnv.data : (rEnv.data && typeof rEnv.data === 'object' && Array.isArray((rEnv.data as { items?: unknown }).items) ? (rEnv.data as { items: unknown[] }).items : []);
      const idMap: Record<number, string> = {};
      const mapped: AdminAccountingExpense[] = rows.map((raw, idx) => {
        const r = raw as Record<string, unknown>;
        const rowId = typeof r.id === 'number' ? r.id : idx + 1;
        if (r.id !== undefined) idMap[rowId] = String(r.id);
        const rawMode = String(r.mode ?? r.paymentMethod ?? 'cash').toLowerCase();
        const mode: AdminAccountingExpense['mode'] = rawMode === 'upi' || rawMode === 'card' || rawMode === 'bank' ? rawMode : 'cash';
        const rawStatus = String(r.status ?? 'PENDING_APPROVAL').toUpperCase();
        const status: AdminAccountingExpense['status'] = rawStatus === 'APPROVED' || rawStatus === 'REJECTED' ? rawStatus : 'PENDING_APPROVAL';
        return {
          id: rowId, date: String(r.expenseDate ?? r.date ?? '').slice(0, 10),
          category: String(r.categoryName ?? r.category ?? 'Miscellaneous') as AdminAccountingExpense['category'],
          description: String(r.description ?? r.title ?? 'Expense'),
          amount: r.amountMinor !== undefined ? Number(r.amountMinor) : Number(r.amount ?? 0),
          paidBy: String(r.paidBy ?? r.createdBy ?? 'Admin'), mode, notes: String(r.notes ?? ''), status,
          branchName: String(r.branchName ?? branches.find((b) => b.id === r.branchId)?.name ?? selectedBranch?.name ?? '—'),
          isPettyCashRequest: Boolean(r.isPettyCashRequest ?? false),
          approvedBy: r.approvedBy ? String(r.approvedBy) : undefined, approvedAt: r.approvedAt ? String(r.approvedAt) : undefined,
        };
      });
      setBackendIdsByRowId(idMap); setExpenses(mapped);
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load expenses';
      setExpenses([]); setIsError(true); setErrorMessage(msg); toast.error(msg, { id: 'admin-accounts-expenses-load-error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, [branches, selectedBranch?.name, selectedBranchId]);

  useEffect(() => {
    let active = true;
    void loadExpenses(() => active);
    return () => { active = false; };
  }, [loadExpenses]);

  const handleAddExpense = async (newExpense: AdminAccountingExpense) => {
    const intent = `create:${newExpense.date}:${newExpense.description}:${newExpense.amount}`;
    setExpenses((current) => [...current, newExpense]);
    const matchedBranch = branches.find((b) => b.name === newExpense.branchName);
    const branchId = matchedBranch?.id ?? (selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : selectedBranch?.id) ?? branches[0]?.id;
    try {
      const modeMap: Record<string, 'CASH' | 'UPI' | 'CARD' | 'BANK'> = { cash: 'CASH', upi: 'UPI', card: 'CARD', bank: 'BANK' };
      const res = await createAdminExpense({
        ...(branchId ? { branchId } : {}), expenseDate: newExpense.date, categoryName: newExpense.category,
        description: newExpense.description, amountMinor: Math.max(1, Math.round(newExpense.amount)),
        paidBy: newExpense.paidBy, mode: modeMap[newExpense.mode] ?? 'CASH',
        notes: newExpense.notes || undefined, isPettyCashRequest: Boolean(newExpense.isPettyCashRequest),
      }, getKey(intent));
      if (!res.success) {
        setExpenses((current) => current.filter((item) => item.id !== newExpense.id));
        toast.error(res.message || 'Failed to save expense to server', { id: 'admin-accounts-expenses-create-error' });
        return;
      }
      clearKey(intent);
      if (res.data && typeof res.data === 'object' && 'id' in res.data) {
        setBackendIdsByRowId((prev) => ({ ...prev, [newExpense.id]: String((res.data as Record<string, unknown>).id) }));
      }
    } catch (err) {
      setExpenses((current) => current.filter((item) => item.id !== newExpense.id));
      toast.error(err instanceof Error ? err.message : 'Failed to save expense to server', { id: 'admin-accounts-expenses-create-error' });
    }
  };

  const handleDelete = () => {
    toast.error(t('DELETE_BLOCKED'), { id: 'admin-accounts-expenses-delete-blocked' });
  };

  const handleApproveExpense = async (expenseId: number, onSuccess: () => void) => {
    const backendId = backendIdsByRowId[expenseId] ?? String(expenseId);
    const intent = `approve:${backendId}`;
    try {
      const res = await updateAdminExpenseApproval(backendId, { status: 'APPROVED' }, getKey(intent));
      if (!res.success) { toast.error(res.message || 'Failed to approve expense', { id: 'admin-accounts-expenses-approve-error' }); return; }
      clearKey(intent);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve expense', { id: 'admin-accounts-expenses-approve-error' });
      return;
    }
    setExpenses((current) => current.map((e) => (e.id === expenseId ? { ...e, status: 'APPROVED', approvedBy: 'Admin', approvedAt: new Date().toISOString() } : e)));
    onSuccess();
    toast.success('Expense request approved and petty cash release authorized.', { id: `admin-expense-approved-${expenseId}` });
  };

  const handleRejectExpense = async (expenseId: number, reason: string, onSuccess: () => void) => {
    const backendId = backendIdsByRowId[expenseId] ?? String(expenseId);
    const intent = `reject:${backendId}`;
    try {
      const res = await updateAdminExpenseApproval(backendId, { status: 'REJECTED', rejectionReason: reason }, getKey(intent));
      if (!res.success) { toast.error(res.message || 'Failed to reject expense', { id: 'admin-accounts-expenses-reject-error' }); return; }
      clearKey(intent);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject expense', { id: 'admin-accounts-expenses-reject-error' });
      return;
    }
    setExpenses((current) => current.map((e) => (e.id === expenseId ? { ...e, status: 'REJECTED', rejectionReason: reason, approvedBy: 'Admin', approvedAt: new Date().toISOString() } : e)));
    onSuccess();
    toast.info('Expense request rejected. Manager notified.', { id: `admin-expense-rejected-${expenseId}` });
  };

  return { expenses, isLoading, isError, errorMessage, refetch: () => loadExpenses(), selectedBranch, isAllBranches, handleAddExpense, handleDelete, handleApproveExpense, handleRejectExpense };
}
