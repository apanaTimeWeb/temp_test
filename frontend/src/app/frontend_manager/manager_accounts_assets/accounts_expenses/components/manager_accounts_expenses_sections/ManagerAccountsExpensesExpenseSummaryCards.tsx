'use client';

import '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_styles/ManagerAccountsExpensesStyles.css';
import type { ManagerAccountsExpensesExpenseSummaryCardsProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { Building,Calendar,TrendingDown,Wallet } from 'lucide-react';

export default function ManagerAccountsExpensesExpenseSummaryCards({
  expenses,
  visibleExpenses,
  formatCurrency,
  labels,
  timeHorizonLabel = 'This Month',
}: ManagerAccountsExpensesExpenseSummaryCardsProps) {
  const totalOutflow = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const activeHorizonOutflow = visibleExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalEntries = visibleExpenses.length;
  const distinctCategories = new Set(visibleExpenses.map((expense) => expense.category)).size;

  const isPettyCash = (exp: (typeof visibleExpenses)[0]) =>
    exp.source === 'petty_cash' || (!exp.source && exp.mode === 'cash');

  const pettyCashOutflow = visibleExpenses
    .filter(isPettyCash)
    .reduce((sum, expense) => sum + expense.amount, 0);

  const bankOutflow = visibleExpenses
    .filter((e) => !isPettyCash(e))
    .reduce((sum, expense) => sum + expense.amount, 0);

  const pettyCashCount = visibleExpenses.filter(isPettyCash).length;
  const bankCount = visibleExpenses.filter((e) => !isPettyCash(e)).length;

  return (
    <div className="space-y-4">
      {/* Primary KPI Grid: Includes Petty Cash Float vs Bank Expense Split */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outflow */}
        <div className="group relative overflow-hidden rounded-2xl border border-danger-bg mex-kpi-rose p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-danger-bg hover:shadow-xl cursor-default select-none flex flex-col justify-between">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-danger dark:text-danger" viewBox="0 0 150 45">
            <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-danger dark:text-danger uppercase tracking-wider">
                {labels.totalExpenses}
              </span>
              <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger dark:text-danger border border-danger-bg flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
                <TrendingDown size={20} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-danger dark:text-danger font-mono">
                {formatCurrency(totalOutflow)}
              </div>
              <p className="mt-1 text-xs text-text-secondary dark:text-text-secondary">Cumulative recorded outflow</p>
            </div>
          </div>
        </div>

        {/* Petty Cash Float */}
        <div className="group relative overflow-hidden rounded-2xl border border-success-bg mex-kpi-emerald p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success-bg hover:shadow-xl cursor-default select-none flex flex-col justify-between">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-success dark:text-success" viewBox="0 0 150 45">
            <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-success dark:text-success uppercase tracking-wider flex items-center gap-1.5">
                <span>Petty Cash Float</span>
              </span>
              <div className="w-10 h-10 rounded-xl bg-success-bg text-success dark:text-success border border-success-bg flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
                <Wallet size={20} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-success dark:text-success font-mono">
                {formatCurrency(pettyCashOutflow)}
              </div>
              <p className="mt-1 text-xs text-success dark:text-success">
                Counter drawer cash ({pettyCashCount} vouchers)
              </p>
            </div>
          </div>
        </div>

        {/* Bank & Owner Direct Expenses */}
        <div className="group relative overflow-hidden rounded-2xl border border-info mex-kpi-sky p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-info hover:shadow-xl cursor-default select-none flex flex-col justify-between">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-info-text" viewBox="0 0 150 45">
            <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-info-text uppercase tracking-wider">
                Bank / Owner Account
              </span>
              <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
                <Building size={20} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-info-text font-mono">
                {formatCurrency(bankOutflow)}
              </div>
              <p className="mt-1 text-xs text-info-text">
                Direct bank & UPI ({bankCount} vouchers)
              </p>
            </div>
          </div>
        </div>

        {/* Selected Horizon Expenses */}
        <div className="group relative overflow-hidden rounded-2xl border border-warning-bg mex-kpi-amber p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning-bg hover:shadow-xl cursor-default select-none flex flex-col justify-between">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-warning dark:text-warning" viewBox="0 0 150 45">
            <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-warning dark:text-warning uppercase tracking-wider">
                {labels.thisMonth}
              </span>
              <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning dark:text-warning border border-warning-bg flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
                <Calendar size={20} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-warning dark:text-warning font-mono">
                {formatCurrency(activeHorizonOutflow)}
              </div>
              <p className="mt-1 text-xs text-text-secondary dark:text-text-secondary">
                {totalEntries} {labels.entries} • {distinctCategories} {labels.categories}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
