'use client';
// RESPONSIBILITY: KPI summary cards separating total, petty cash float, bank/owner, and horizon spend.
import type { ManagerAccountsExpensesExpenseSummaryCardsProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { Building, Calendar, TrendingDown, Wallet } from 'lucide-react';

export default function ManagerAccountsExpensesExpenseSummaryCards({
  expenses,
  visibleExpenses,
  isError = false,
  formatCurrency,
  labels,
}: ManagerAccountsExpensesExpenseSummaryCardsProps) {
  const totalOutflow = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const activeHorizonOutflow = visibleExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalEntries = visibleExpenses.length;
  const distinctCategories = new Set(visibleExpenses.map((expense) => expense.category)).size;

  const isPettyCash = (exp: (typeof visibleExpenses)[0]) =>
    exp.source === 'petty_cash' || (!exp.source && exp.mode === 'cash');

  const pettyCashRows = visibleExpenses.filter(isPettyCash);
  const bankRows = visibleExpenses.filter((e) => !isPettyCash(e));

  const pettyCashOutflow = pettyCashRows.reduce((sum, expense) => sum + expense.amount, 0);
  const bankOutflow = bankRows.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="rounded-2xl border border-danger bg-danger-bg p-5 shadow-card flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-danger-text uppercase tracking-wider">
            {labels.totalExpenses}
          </span>
          <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
            <TrendingDown size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-danger-text font-mono">
            {isError ? '—' : formatCurrency(totalOutflow)}
          </div>
          <p className="mt-1 text-xs text-text-secondary">{labels.cumulativeRecordedOutflow}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-success bg-success-bg p-5 shadow-card flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-success-text uppercase tracking-wider">
            {labels.pettyCashFloat}
          </span>
          <div className="w-10 h-10 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0">
            <Wallet size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-success-text font-mono">
            {isError ? '—' : formatCurrency(pettyCashOutflow)}
          </div>
          <p className="mt-1 text-xs text-success-text">
            {labels.counterDrawerCash(pettyCashRows.length)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-info bg-info-bg p-5 shadow-card flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-info-text uppercase tracking-wider">
            {labels.bankOwnerAccount}
          </span>
          <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0">
            <Building size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-info-text font-mono">
            {isError ? '—' : formatCurrency(bankOutflow)}
          </div>
          <p className="mt-1 text-xs text-info-text">
            {labels.directBankUpi(bankRows.length)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-warning bg-warning-bg p-5 shadow-card flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-warning-text uppercase tracking-wider">
            {labels.thisMonth}
          </span>
          <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
            <Calendar size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-warning-text font-mono">
            {isError ? '—' : formatCurrency(activeHorizonOutflow)}
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            {totalEntries} {labels.entries} • {distinctCategories} {labels.categories}
          </p>
        </div>
      </div>
    </div>
  );
}
