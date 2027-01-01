'use client';
// RESPONSIBILITY: KPI summary cards separating total, petty cash float, bank/owner, and horizon spend.
import type { ManagerAccountsExpensesExpenseSummaryCardsProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { Building, Calendar, TrendingDown, Wallet } from 'lucide-react';

export default function ManagerAccountsExpensesExpenseSummaryCards({
  visibleExpenses,
  isError = false,
  formatCurrency,
  labels,
}: ManagerAccountsExpensesExpenseSummaryCardsProps) {
  const isUnrealized = (status?: string) =>
    status !== undefined && ['PENDING_APPROVAL', 'REJECTED'].includes(status.trim().toUpperCase());

  // MGR-26.2 & MGR-26.4: Realized KPIs respect active time horizon & exclude PENDING_APPROVAL / REJECTED rows, grouped by currency.
  const fmtGrouped = (rows: typeof visibleExpenses): string => {
    const map = new Map<string, number>();
    for (const e of rows) {
      const ccy = String((e as { currency?: string }).currency ?? 'INR').toUpperCase();
      map.set(ccy, (map.get(ccy) ?? 0) + e.amount);
    }
    if (map.size === 0) return formatCurrency(0);
    return Array.from(map.entries()).map(([ccy, amt]) =>
      ccy === 'INR'
        ? formatCurrency(amt)
        : new Intl.NumberFormat('en-US', { style: 'currency', currency: ccy, maximumFractionDigits: 2 }).format(amt / 100),
    ).join(' · ');
  };
  const realizedRows = visibleExpenses.filter((e) => !isUnrealized(e.status));
  const pendingRows = visibleExpenses.filter((e) => (e.status ?? '').trim().toUpperCase() === 'PENDING_APPROVAL');
  const pendingOutflowFormatted = fmtGrouped(pendingRows);
  const totalOutflowFormatted = fmtGrouped(realizedRows);
  const totalEntries = realizedRows.length;
  const distinctCategories = new Set(realizedRows.map((expense) => expense.category)).size;

  const isPettyCash = (exp: (typeof realizedRows)[0]) =>
    exp.source === 'petty_cash' || (!exp.source && exp.mode === 'cash');

  const pettyCashRows = realizedRows.filter(isPettyCash);
  const bankRows = realizedRows.filter((e) => !isPettyCash(e));

  const pettyCashOutflowFormatted = fmtGrouped(pettyCashRows);
  const bankOutflowFormatted = fmtGrouped(bankRows);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="rounded-2xl border border-danger bg-danger-bg p-5 shadow-card flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-danger-text uppercase tracking-wider">
            {labels.totalExpenses}
          </span>
          <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
            <TrendingDown size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 min-w-0">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-danger-text font-mono break-words">
            {isError ? '—' : totalOutflowFormatted}
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            {!isError && pendingRows.length > 0 && labels.pendingApprovalSummary
              ? labels.pendingApprovalSummary(pendingOutflowFormatted, pendingRows.length)
              : labels.cumulativeRecordedOutflow}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-success bg-success-bg p-5 shadow-card flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-success-text uppercase tracking-wider">
            {labels.pettyCashFloat}
          </span>
          <div className="w-10 h-10 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0">
            <Wallet size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 min-w-0">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-success-text font-mono break-words">
            {isError ? '—' : pettyCashOutflowFormatted}
          </div>
          <p className="mt-1 text-xs text-success-text">
            {labels.counterDrawerCash(pettyCashRows.length)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-info bg-info-bg p-5 shadow-card flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-info-text uppercase tracking-wider">
            {labels.bankOwnerAccount}
          </span>
          <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0">
            <Building size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 min-w-0">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-info-text font-mono break-words">
            {isError ? '—' : bankOutflowFormatted}
          </div>
          <p className="mt-1 text-xs text-info-text">
            {labels.directBankUpi(bankRows.length)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-warning bg-warning-bg p-5 shadow-card flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-warning-text uppercase tracking-wider">
            {labels.thisMonth}
          </span>
          <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
            <Calendar size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 min-w-0">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-warning-text font-mono break-words">
            {isError ? '—' : totalOutflowFormatted}
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            {totalEntries} {labels.entries} • {distinctCategories} {labels.categories}
          </p>
        </div>
      </div>
    </div>
  );
}
