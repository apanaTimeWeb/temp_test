'use client';

import type { AdminAccountsExpensesHeaderSectionProps } from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import { Plus, Printer, Receipt } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function AdminAccountsExpensesHeaderSection({
  onAddExpense,
  canMutate,
  manageCategoriesSlot,
}: AdminAccountsExpensesHeaderSectionProps) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');
  const tl = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);

  return (
    <header className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-text">
          <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
          {tl('HEADER_BADGE', 'Operational Expense Ledger')}
        </span>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('TITLE')}</h1>
          <p className="mt-1 text-xs sm:text-sm text-text-secondary">
            {t('SUBTITLE')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {manageCategoriesSlot}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-text-primary shadow-card hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            <Printer size={15} strokeWidth={2} aria-hidden="true" />
            <span>{tl('PRINT', 'Print')}</span>
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!canMutate}
            title={!canMutate ? t('CREATE_BLOCKED') : undefined}
            onClick={onAddExpense}
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            {t('ADD_EXPENSE')}
          </button>
        </div>
      </div>
    </header>
  );
}

export default AdminAccountsExpensesHeaderSection;
