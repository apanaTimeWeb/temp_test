'use client';
// RESPONSIBILITY: Accessible localized selector for expense fund source and payment mode.
import '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_styles/ManagerAccountsExpensesStyles.css';
import type { ManagerAccountsExpensesAddExpenseModalFormData } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesExpenseDraftSchema';
import { Building, CreditCard, Smartphone, Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { UseFormSetValue } from 'react-hook-form';

interface ManagerAccountsExpensesPaymentModeSelectorProps {
  selectedMode: ManagerAccountsExpensesAddExpenseModalFormData['mode'];
  selectedSource: string;
  setValue: UseFormSetValue<ManagerAccountsExpensesAddExpenseModalFormData>;
}

const MODE_DEFS = [
  { id: 'cash' as const, labelKey: 'mode_cash_counter', icon: Wallet, activeClass: 'mex-mode-cash-active' },
  { id: 'upi' as const, labelKey: 'mode_upi_qr', icon: Smartphone, activeClass: 'mex-mode-upi-active' },
  { id: 'card' as const, labelKey: 'mode_card_pos', icon: CreditCard, activeClass: 'mex-mode-card-active' },
  { id: 'bank' as const, labelKey: 'mode_bank_transfer', icon: Building, activeClass: 'mex-mode-bank-active' },
] as const;

export function ManagerAccountsExpensesPaymentModeSelector({
  selectedMode,
  selectedSource,
  setValue,
}: ManagerAccountsExpensesPaymentModeSelectorProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');

  return (
    <>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
          <span id="expense-fund-source-label" className="text-xs font-semibold text-text-secondary">
            {tUi('expense_fund_source')} <span className="text-danger-text">*</span>
          </span>
          <span className="text-xs text-text-secondary">{tUi('fund_source_hint')}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-labelledby="expense-fund-source-label">
          <button
            type="button"
            aria-pressed={selectedSource === 'petty_cash'}
            onClick={() => {
              setValue('source', 'petty_cash', { shouldDirty: true });
              if (selectedMode !== 'cash') setValue('mode', 'cash', { shouldDirty: true, shouldValidate: true });
            }}
            className={`flex min-h-11 items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold motion-safe:transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
              selectedSource === 'petty_cash'
                ? 'border-success bg-success-bg text-success-text'
                : 'border-border bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <div className="w-9 h-9 rounded-lg bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0">
              <Wallet size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-text-primary">{tUi('petty_cash_float')}</p>
              <p className="text-xs font-normal text-text-secondary">{tUi('counter_cash_drawer_spend')}</p>
            </div>
          </button>

          <button
            type="button"
            aria-pressed={selectedSource === 'bank_direct'}
            onClick={() => {
              setValue('source', 'bank_direct', { shouldDirty: true });
              if (selectedMode === 'cash') setValue('mode', 'bank', { shouldDirty: true, shouldValidate: true });
            }}
            className={`flex min-h-11 items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold motion-safe:transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
              selectedSource === 'bank_direct'
                ? 'border-info bg-info-bg text-info-text'
                : 'border-border bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <div className="w-9 h-9 rounded-lg bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0">
              <Building size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-text-primary">{tUi('bank_owner_account')}</p>
              <p className="text-xs font-normal text-text-secondary">{tUi('direct_bank_upi_outflow')}</p>
            </div>
          </button>
        </div>
      </div>

      <div>
        <span id="expense-payment-mode-label" className="text-xs font-semibold text-text-secondary block mb-1.5">
          {tUi('payment_mode')} <span className="text-danger-text">*</span>
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-labelledby="expense-payment-mode-label">
          {MODE_DEFS.map((mode) => {
            const Icon = mode.icon;
            const isSelected = selectedMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setValue('mode', mode.id, { shouldDirty: true, shouldValidate: true });
                  setValue('source', mode.id === 'cash' ? 'petty_cash' : 'bank_direct', { shouldDirty: true });
                }}
                className={`flex min-h-11 flex-col items-center justify-center gap-1 p-2.5 rounded-xl border text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isSelected
                    ? `${mode.activeClass} font-bold`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border-border'
                }`}
              >
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
                <span>{tUi(mode.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
