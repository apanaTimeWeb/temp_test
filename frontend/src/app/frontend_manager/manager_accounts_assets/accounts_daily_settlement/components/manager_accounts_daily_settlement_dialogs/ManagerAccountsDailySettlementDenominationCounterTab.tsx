'use client';
// RESPONSIBILITY: Renders denomination summary KPIs, denomination grid, retained float split, and validated handover fields.

import { ManagerAccountsDailySettlementDenominationGrid } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementDenominationGrid';
import {
  SETTLEMENT_MAX_BANK_REF_LENGTH,
  SETTLEMENT_MAX_NAME_LENGTH,
  SETTLEMENT_MAX_NOTES_LENGTH,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import type { ManagerDailySettlementHandoverFormValues } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema';
import {
  CURRENCY_SYMBOL_TEXT,
  formatInrRupees,
  type DenominationCounts,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';

interface ManagerAccountsDailySettlementDenominationCounterTabProps {
  form: UseFormReturn<ManagerDailySettlementHandoverFormValues>;
  counts: DenominationCounts;
  totalPhysicalCash: number;
  expectedCashRupees: number;
  discrepancy: number;
  retainedFloat: number;
  handoverAmount: number;
  onCountChange: (key: keyof DenominationCounts, value: string) => void;
  onReset: () => void;
}

export function ManagerAccountsDailySettlementDenominationCounterTab({
  form,
  counts,
  totalPhysicalCash,
  expectedCashRupees,
  discrepancy,
  retainedFloat,
  handoverAmount,
  onCountChange,
  onReset,
}: ManagerAccountsDailySettlementDenominationCounterTabProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const locale = useLocale();
  const fmt = (val: number) => formatInrRupees(val, locale);
  const { errors } = form.formState;
  const translateErr = (msg?: string) => (msg ? tUi(msg) : undefined);

  const discClass =
    discrepancy === 0
      ? 'bg-success-bg border-success text-success-text'
      : discrepancy > 0
      ? 'bg-warning-bg border-warning text-warning-text'
      : 'bg-danger-bg border-danger text-danger-text';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-card border border-border shadow-card space-y-1">
          <span className="text-xs text-text-secondary font-medium uppercase tracking-wider block">
            {tUi('denom_physical_cash')}
          </span>
          <div className="text-xl font-bold font-mono text-text-primary">{fmt(totalPhysicalCash)}</div>
          <span className="text-xs text-text-secondary">{tUi('denom_sum_notes')}</span>
        </div>

        <div className="p-3.5 rounded-xl bg-card border border-border shadow-card space-y-1">
          <span className="text-xs text-text-secondary font-medium uppercase tracking-wider block">
            {tUi('denom_expected_cash')}
          </span>
          <div className="text-xl font-bold font-mono text-text-secondary">{fmt(expectedCashRupees)}</div>
          <span className="text-xs text-text-secondary">{tUi('denom_per_shift_ledger')}</span>
        </div>

        <div className={`p-3.5 rounded-xl border shadow-card space-y-1 ${discClass}`}>
          <span className="text-xs font-semibold uppercase tracking-wider block">{tUi('denom_discrepancy')}</span>
          <div className="text-lg font-bold font-mono flex items-center gap-1.5">
            {discrepancy === 0 ? (
              <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>
              {discrepancy === 0
                ? tUi('denom_matched', { amount: fmt(0) })
                : discrepancy > 0
                ? tUi('denom_surplus', { amount: fmt(discrepancy) })
                : tUi('denom_shortage', { amount: fmt(Math.abs(discrepancy)) })}
            </span>
          </div>
          <span className="text-xs">
            {discrepancy === 0
              ? tUi('denom_balanced_desc')
              : discrepancy > 0
              ? tUi('denom_surplus_desc')
              : tUi('denom_shortage_desc')}
          </span>
        </div>
      </div>

      <ManagerAccountsDailySettlementDenominationGrid
        counts={counts}
        totalPhysicalCash={totalPhysicalCash}
        onCountChange={onCountChange}
        onReset={onReset}
      />

      <div className="p-4 rounded-xl border border-border bg-card space-y-3">
        <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
          {tUi('denom_split_heading')}
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="retained-float-input" className="text-xs text-text-secondary font-medium block mb-1">
              {tUi('denom_retained_float_label')}
            </label>
            <div className="relative">
              <span className="absolute start-3 top-1/2 -translate-y-1/2 text-xs font-bold text-text-secondary">
                {CURRENCY_SYMBOL_TEXT}
              </span>
              <input
                id="retained-float-input"
                type="number"
                min={0}
                step={1}
                aria-invalid={Boolean(errors.retainedFloat)}
                aria-describedby={errors.retainedFloat ? 'retained-float-err' : 'retained-float-help'}
                {...form.register('retainedFloat', { valueAsNumber: true })}
                placeholder="0"
                className="w-full min-h-11 ps-7 pe-3 py-2 text-xs font-mono font-bold bg-input border border-border rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus"
              />
            </div>
            {errors.retainedFloat ? (
              <p id="retained-float-err" role="alert" className="text-xs text-danger-text mt-1">
                {translateErr(errors.retainedFloat.message)}
              </p>
            ) : (
              <span id="retained-float-help" className="text-xs text-text-secondary mt-1 block">
                {tUi('denom_retained_float_help')}
              </span>
            )}
          </div>

          <div>
            <span className="text-xs text-text-secondary font-medium block mb-1">
              {tUi('denom_net_handover_label')}
            </span>
            <div className="min-h-11 px-3 py-2 rounded-lg bg-info-bg border border-info text-info-text font-mono font-bold text-sm flex items-center justify-between gap-2">
              <span>{tUi('denom_to_handover')}</span>
              <span>{fmt(handoverAmount)}</span>
            </div>
            <span className="text-xs text-info-text mt-1 block">
              {tUi('denom_handover_formula', {
                counted: fmt(totalPhysicalCash),
                retained: fmt(Number.isFinite(retainedFloat) ? retainedFloat : 0),
              })}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
          <div>
            <label htmlFor="owner-name-input" className="text-xs text-text-secondary font-medium block mb-1">
              {tUi('denom_owner_label')} <span className="text-danger-text" aria-hidden="true">*</span>
            </label>
            <input
              id="owner-name-input"
              maxLength={SETTLEMENT_MAX_NAME_LENGTH}
              type="text"
              aria-required="true"
              aria-invalid={Boolean(errors.ownerName)}
              aria-describedby={errors.ownerName ? 'owner-name-err' : undefined}
              placeholder={tUi('denom_owner_placeholder')}
              {...form.register('ownerName')}
              className="w-full min-h-11 px-3 py-2 text-xs bg-input border border-border rounded-lg text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus"
            />
            {errors.ownerName ? (
              <p id="owner-name-err" role="alert" className="text-xs text-danger-text mt-1">
                {translateErr(errors.ownerName.message)}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="manager-name-input" className="text-xs text-text-secondary font-medium block mb-1">
              {tUi('denom_manager_label')} <span className="text-danger-text" aria-hidden="true">*</span>
            </label>
            <input
              id="manager-name-input"
              maxLength={SETTLEMENT_MAX_NAME_LENGTH}
              type="text"
              aria-required="true"
              aria-invalid={Boolean(errors.managerName)}
              aria-describedby={errors.managerName ? 'manager-name-err' : undefined}
              placeholder={tUi('denom_manager_placeholder')}
              {...form.register('managerName')}
              className="w-full min-h-11 px-3 py-2 text-xs bg-input border border-border rounded-lg text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus"
            />
            {errors.managerName ? (
              <p id="manager-name-err" role="alert" className="text-xs text-danger-text mt-1">
                {translateErr(errors.managerName.message)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="bank-ref-input" className="text-xs text-text-secondary font-medium block mb-1">
              {tUi('denom_bank_ref_label')}
            </label>
            <input
              id="bank-ref-input"
              maxLength={SETTLEMENT_MAX_BANK_REF_LENGTH}
              type="text"
              placeholder={tUi('denom_bank_ref_placeholder')}
              {...form.register('bankReferenceNumber')}
              className="w-full min-h-11 px-3 py-2 text-xs bg-input border border-border rounded-lg text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus"
            />
          </div>

          <div>
            <label htmlFor="manager-notes-input" className="text-xs text-text-secondary font-medium block mb-1">
              {tUi('denom_notes_label')}
            </label>
            <input
              id="manager-notes-input"
              maxLength={SETTLEMENT_MAX_NOTES_LENGTH}
              type="text"
              placeholder={tUi('denom_notes_placeholder')}
              {...form.register('managerNotes')}
              className="w-full min-h-11 px-3 py-2 text-xs bg-input border border-border rounded-lg text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
