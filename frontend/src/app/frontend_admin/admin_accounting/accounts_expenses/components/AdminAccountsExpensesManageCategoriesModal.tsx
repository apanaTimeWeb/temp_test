'use client';
// RESPONSIBILITY: Manage expense categories (one-click starter presets, inline rename, guarded delete) owned by admin_accounting/accounts_expenses.

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Pencil, Sparkles, Tags, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  deleteAdminExpenseCategory,
  seedDefaultAdminExpenseCategories,
  updateAdminExpenseCategory,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.api';
import {
  adminAccountsExpensesQueryKeys,
  type QueryTenantScope,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.query_keys';
import { resolveAdminAccountsExpensesErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/resolveAdminAccountsExpensesErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';

export interface ManagedExpenseCategoryItem {
  id: string;
  libraryId: string;
  name: string;
  color: string;
}

interface AdminAccountsExpensesManageCategoriesModalProps {
  categories: readonly ManagedExpenseCategoryItem[];
  defaultCurrency?: string;
  scope?: QueryTenantScope;
}

export function AdminAccountsExpensesManageCategoriesModal({
  categories,
  defaultCurrency = 'INR',
  scope,
}: AdminAccountsExpensesManageCategoriesModalProps) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: scope ? adminAccountsExpensesQueryKeys.all(scope) : ['admin', 'accounting', 'expenses'],
    });

  const handleError = (err: unknown, fallback: string, toastId: string) => {
    toast.error(
      resolveAdminAccountsExpensesErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: fallback }),
      { id: toastId },
    );
  };

  const handleSeedDefaults = async () => {
    setIsSeeding(true);
    try {
      const result = await seedDefaultAdminExpenseCategories(defaultCurrency, createIdempotencyKey());
      await invalidate();
      toast.success(
        result.createdCount > 0
          ? tl('CATEGORY_SEED_SUCCESS', `Added ${result.createdCount} starter categories`, { count: result.createdCount })
          : tl('CATEGORY_SEED_NONE', 'All starter categories already exist'),
        { id: 'expense-category-seed-ok' },
      );
    } catch (err) {
      handleError(err, tl('CATEGORY_SEED_FAILED', 'Failed to add starter categories'), 'expense-category-seed-err');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleSaveRename = async (cat: ManagedExpenseCategoryItem) => {
    const trimmed = editingName.trim();
    if (trimmed.length < 2) {
      toast.error(t('CATEGORY_MODAL_NAME_MIN'), { id: 'expense-category-rename-min' });
      return;
    }
    setBusyId(cat.id);
    try {
      await updateAdminExpenseCategory(cat.id, { name: trimmed }, createIdempotencyKey());
      await invalidate();
      setEditingId(null);
      setEditingName('');
      toast.success(tl('CATEGORY_RENAME_SUCCESS', `Category renamed to "${trimmed}"`, { name: trimmed }), { id: 'expense-category-rename-ok' });
    } catch (err) {
      handleError(err, tl('CATEGORY_RENAME_FAILED', 'Failed to rename category'), 'expense-category-rename-err');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (cat: ManagedExpenseCategoryItem) => {
    setBusyId(cat.id);
    try {
      await deleteAdminExpenseCategory(cat.id);
      await invalidate();
      setConfirmDeleteId(null);
      toast.success(tl('CATEGORY_DELETE_SUCCESS', `Category "${cat.name}" removed`, { name: cat.name }), { id: 'expense-category-delete-ok' });
    } catch (err) {
      handleError(err, tl('CATEGORY_DELETE_FAILED', 'Cannot delete category (it may be in use)'), 'expense-category-delete-err');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="admin_accounts_expenses-manage-categories-trigger"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-text-primary shadow-card hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
      >
        <Tags size={15} strokeWidth={2} aria-hidden="true" />
        <span>{tl('CATEGORY_MANAGE_TRIGGER', 'Manage Categories')}</span>
      </button>

      <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setEditingId(null); setConfirmDeleteId(null); } }}>
        <DialogContent className="space-y-4 max-w-lg">
          <DialogTitle>{tl('CATEGORY_MANAGE_TITLE', 'Manage Expense Categories')}</DialogTitle>
          <DialogDescription>{tl('CATEGORY_MANAGE_DESC', 'Add starter presets, rename categories, or delete unused ones.')}</DialogDescription>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-highlight p-3">
            <span className="text-xs text-text-secondary">{tl('CATEGORY_SEED_HINT', 'Need common library categories?')}</span>
            <button
              type="button"
              data-testid="admin_accounts_expenses-seed-categories-btn"
              disabled={isSeeding}
              onClick={() => void handleSeedDefaults()}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
            >
              {isSeeding ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
              <span>{tl('CATEGORY_SEED_BUTTON', 'Add Starter Presets')}</span>
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {categories.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-text-secondary">
                {tl('CATEGORY_MANAGE_EMPTY', 'No custom categories yet. Click "Add Starter Presets" above to populate common categories.')}
              </p>
            ) : (
              categories.map((cat) => {
                const isEditing = editingId === cat.id;
                const isConfirmingDelete = confirmDeleteId === cat.id;
                const isBusy = busyId === cat.id;
                return (
                  <div key={cat.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2">
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          id={`admin-expense-cat-edit-${cat.id}`}
                          name={`expenseCategoryEdit_${cat.id}`}
                          type="text"
                          maxLength={80}
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          aria-label={t('CATEGORY_MODAL_NAME')}
                          className="min-h-11 flex-1 rounded-md border border-border-input bg-input px-2.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={tl('CATEGORY_SAVE_RENAME', 'Save category name')}
                          onClick={() => void handleSaveRename(cat)}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md bg-success-bg text-success-text hover:opacity-90 cursor-pointer"
                        >
                          {isBusy ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={t('CANCEL')}
                          onClick={() => { setEditingId(null); setEditingName(''); }}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-surface-hover cursor-pointer"
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="truncate text-xs font-semibold text-text-primary">{cat.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDelete(cat)}
                                className="min-h-11 rounded-md bg-danger px-2.5 text-xs font-semibold text-on-danger cursor-pointer disabled:opacity-60"
                              >
                                {isBusy ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : t('DELETE')}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-11 rounded-md border border-border px-2.5 text-xs font-medium text-text-secondary hover:bg-surface-hover cursor-pointer"
                              >
                                {t('CANCEL')}
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                aria-label={`Rename ${cat.name}`}
                                onClick={() => { setEditingId(cat.id); setEditingName(cat.name); setConfirmDeleteId(null); }}
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
                              >
                                <Pencil size={14} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${cat.name}`}
                                onClick={() => { setConfirmDeleteId(cat.id); setEditingId(null); }}
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-danger bg-danger-bg text-danger-text hover:opacity-90 cursor-pointer"
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('VOUCHER_CLOSE')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
