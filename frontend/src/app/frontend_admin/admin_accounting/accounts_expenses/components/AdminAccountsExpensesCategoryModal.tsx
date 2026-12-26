'use client';

import { useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { z } from 'zod';

import { createAdminExpenseCategory } from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.api';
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

type CategoryFormValues = { name: string; color: string };

const COLOR_SWATCHES = [
  { label: 'Indigo', value: '#6366f1', swatchClass: 'bg-info' },
  { label: 'Emerald', value: '#10b981', swatchClass: 'bg-success' },
  { label: 'Amber', value: '#f59e0b', swatchClass: 'bg-warning' },
  { label: 'Rose', value: '#ef4444', swatchClass: 'bg-danger' },
  { label: 'Brand', value: '#25d366', swatchClass: 'bg-primary' },
] as const;

interface AdminAccountsExpensesCategoryModalProps {
  defaultCurrency?: string;
  scope?: QueryTenantScope;
  onCreated?: (category: { id: string; libraryId: string; name: string; color: string }) => void;
}

export function AdminAccountsExpensesCategoryModal({
  defaultCurrency = 'INR',
  scope,
  onCreated,
}: AdminAccountsExpensesCategoryModalProps) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<string | null>(null);
  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t('CATEGORY_MODAL_NAME_MIN')).max(80, t('CATEGORY_MODAL_NAME_MAX')),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/, t('CATEGORY_MODAL_COLOR_INVALID')),
      }),
    [t],
  );
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', color: '#6366f1' },
  });
  const selectedColor = form.watch('color');

  const onSubmit = form.handleSubmit(async (values) => {
    const key = idempotencyKeyRef.current ?? createIdempotencyKey();
    idempotencyKeyRef.current = key;
    try {
      const created = await createAdminExpenseCategory(
        { name: values.name.trim(), color: values.color, currency: defaultCurrency },
        key,
      );
      idempotencyKeyRef.current = null;
      await queryClient.invalidateQueries({
        queryKey: scope ? adminAccountsExpensesQueryKeys.all(scope) : ['admin', 'accounting', 'expenses'],
      });
      toast.success(t('CATEGORY_MODAL_CREATED', { name: created.name }), { id: 'expense-category-created' });
      onCreated?.(created);
      form.reset({ name: '', color: '#6366f1' });
      setOpen(false);
    } catch (err) {
      toast.error(
        resolveAdminAccountsExpensesErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('CATEGORY_MODAL_CREATE_FAILED'),
        }),
        { id: 'expense-category-create-error' },
      );
    }
  });

  return (
    <>
      <button
        type="button"
        data-testid="admin_accounts_expenses-add-category-trigger"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <Plus size={14} strokeWidth={2} aria-hidden="true" />
        {t('CATEGORY_MODAL_TRIGGER')}
      </button>
      <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) idempotencyKeyRef.current = null; }}>
        <DialogContent className="space-y-4">
          <DialogTitle>{t('CATEGORY_MODAL_TITLE')}</DialogTitle>
          <DialogDescription>{t('CATEGORY_MODAL_DESC')}</DialogDescription>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="new-expense-category-name" className="block text-sm font-medium text-text-secondary">
                {t('CATEGORY_MODAL_NAME')}
              </label>
              <input
                id="new-expense-category-name"
                maxLength={80}
                placeholder={t('CATEGORY_MODAL_NAME_PLACEHOLDER')}
                aria-invalid={Boolean(form.formState.errors.name)}
                aria-describedby={form.formState.errors.name ? 'new-expense-category-name-error' : undefined}
                className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                {...form.register('name')}
              />
              {form.formState.errors.name && (
                <p id="new-expense-category-name-error" role="alert" className="mt-1 text-xs text-danger-text">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>
            <div>
              <span className="block text-sm font-medium text-text-secondary">{t('CATEGORY_MODAL_COLOR')}</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.value}
                    type="button"
                    aria-label={sw.label}
                    aria-pressed={selectedColor === sw.value}
                    onClick={() => form.setValue('color', sw.value, { shouldDirty: true })}
                    className={`min-h-11 min-w-11 rounded-md border-2 ${sw.swatchClass} ${selectedColor === sw.value ? 'border-border-focus ring-2 ring-focus-ring' : 'border-border'}`}
                  />
                ))}
              </div>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {t('CANCEL')}
              </button>
              <button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
              >
                {form.formState.isSubmitting && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
                {t('CATEGORY_MODAL_SAVE')}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
