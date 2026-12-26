'use client';
// RESPONSIBILITY: Auto-expense ledger posting toggle and fund source picker for maintenance orders.
import { formatMaintenanceInrRupees } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceExportHelpers';
import { useTranslations } from 'next-intl';

interface Props {
  costValue: number;
  autoPostToExpenses: boolean;
  setAutoPostToExpenses: (checked: boolean) => void;
  expensePaymentSource: 'petty_cash' | 'bank_direct';
  setExpensePaymentSource: (src: 'petty_cash' | 'bank_direct') => void;
}

export function ManagerAssetsMaintenanceAutoExpenseCard({
  costValue, autoPostToExpenses, setAutoPostToExpenses, expensePaymentSource, setExpensePaymentSource,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  if (costValue <= 0) return null;

  return (
    <div className="p-3 rounded-xl border border-success bg-success-bg space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-success-text flex items-center gap-2 cursor-pointer min-h-11">
          <input
            id="maintenance-auto-post-expenses"
            name="autoPostToExpenses"
            type="checkbox"
            checked={autoPostToExpenses}
            onChange={(e) => setAutoPostToExpenses(e.target.checked)}
            className="rounded border-border text-success-text focus:ring-border-focus w-4 h-4 cursor-pointer"
          />
          <span>{tUi('auto_post_expenses_title')}</span>
        </label>
        <span className="text-xs text-success-text font-mono font-bold">{formatMaintenanceInrRupees(costValue)}</span>
      </div>
      <p className="text-xs text-success-text leading-relaxed pl-6">{tUi('auto_post_expenses_desc')}</p>
      {autoPostToExpenses && (
        <div className="pl-6 pt-1 flex items-center gap-2 text-xs flex-wrap">
          <span className="text-text-secondary font-medium">{tUi('expense_fund_source')}</span>
          <button
            type="button"
            aria-pressed={expensePaymentSource === 'petty_cash'}
            onClick={() => setExpensePaymentSource('petty_cash')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              expensePaymentSource === 'petty_cash' ? 'bg-success text-on-success border-success' : 'bg-card text-text-secondary border-border'
            }`}
          >
            {tUi('petty_cash_float')}
          </button>
          <button
            type="button"
            aria-pressed={expensePaymentSource === 'bank_direct'}
            onClick={() => setExpensePaymentSource('bank_direct')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              expensePaymentSource === 'bank_direct' ? 'bg-info text-on-info border-info' : 'bg-card text-text-secondary border-border'
            }`}
          >
            {tUi('bank_owner_direct')}
          </button>
        </div>
      )}
    </div>
  );
}
