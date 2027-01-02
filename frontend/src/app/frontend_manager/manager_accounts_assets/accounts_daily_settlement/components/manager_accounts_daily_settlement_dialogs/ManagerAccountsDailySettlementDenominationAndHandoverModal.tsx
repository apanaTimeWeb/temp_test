'use client';
// RESPONSIBILITY: Hosts denomination counter and handover receipt modal with focus trap, scroll lock, dirty guard, and async submit locking.

import { ManagerAccountsDailySettlementDenominationCounterTab } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementDenominationCounterTab';
import { ManagerAccountsDailySettlementHandoverReceiptTab } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementHandoverReceiptTab';
import { useManagerAccountsDailySettlementDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementDialogA11y';
import { useManagerAccountsDailySettlementHandoverForm } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementHandoverForm';
import type {
  Entry,
  HandoverConfirmationData,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import {
  DENOMINATIONS,
  formatInrRupees,
  type DenominationCounts,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Check, CheckCircle2, Coins, Copy, Loader2, Printer, Receipt, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

export { DENOMINATIONS };
export type { DenominationCounts };

export interface ManagerAccountsDailySettlementDenominationAndHandoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry?: Entry | null;
  availableShifts?: readonly string[];
  defaultSettlementDate?: string;
  branchLabel?: string;
  defaultManagerName?: string;
  formatCurrency?: (val: number) => string;
  onConfirmSettlement?: (data: HandoverConfirmationData) => Promise<boolean | void> | boolean | void;
}

export function ManagerAccountsDailySettlementDenominationAndHandoverModal({
  isOpen,
  onClose,
  entry,
  availableShifts,
  defaultSettlementDate,
  branchLabel,
  defaultManagerName,
  onConfirmSettlement,
}: ManagerAccountsDailySettlementDenominationAndHandoverModalProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const shiftChoices = useMemo(() => (availableShifts && availableShifts.length > 0 ? availableShifts : []), [availableShifts]);
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const [selectedShift, setSelectedShift] = useState<string>(entry?.shift || shiftChoices[0] || '');
  const [selectedDate, setSelectedDate] = useState<string>(entry?.settlementDate || defaultSettlementDate || todayIst);
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedShift(entry?.shift || shiftChoices[0] || '');
    setSelectedDate(entry?.settlementDate || defaultSettlementDate || todayIst);
    setDateError(null);
  }, [isOpen, entry?.shift, entry?.settlementDate, defaultSettlementDate, shiftChoices, todayIst]);

  const vm = useManagerAccountsDailySettlementHandoverForm({
    isOpen,
    entry,
    defaultManagerName,
    branchLabel,
    onConfirmSettlement: onConfirmSettlement
      ? (payload) =>
          onConfirmSettlement({
            ...payload,
            shiftName: entry?.shift || selectedShift,
            settlementDate: entry?.settlementDate || selectedDate,
          })
      : undefined,
    onClose,
  });

  useModalScrollLock(isOpen);
  useManagerAccountsDailySettlementDialogA11y(isOpen, dialogRef, vm.requestClose, { isBusy: vm.isSubmitting });

  if (!isOpen) return null;

  const fmt = (val: number) => formatInrRupees(val, locale);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="denomination-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-2 sm:p-4 bg-page/80 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) vm.requestClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-3xl rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden my-4"
      >
        <div className="flex items-start justify-between p-4 sm:p-5 border-b border-border bg-surface-highlight gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0">
              <Coins size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="denomination-modal-title" className="text-base font-bold text-text-primary">
                  {tUi('denom_modal_title')}
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full font-bold uppercase bg-success-bg text-success-text border border-success">
                  {entry?.shift || selectedShift || tUi('denom_default_shift')}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">{tUi('denom_modal_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={vm.requestClose}
            disabled={vm.isSubmitting}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-50"
            aria-label={tUi('close_dialog')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 pt-3 border-b border-border bg-card print:hidden">
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => vm.setActiveTab('counter')}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring whitespace-nowrap ${
                vm.activeTab === 'counter'
                  ? 'border-success text-success-text font-bold'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
              }`}
            >
              <Coins size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('denom_tab_counter')}</span>
            </button>
            <button
              type="button"
              onClick={() => vm.setActiveTab('receipt')}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring whitespace-nowrap ${
                vm.activeTab === 'receipt'
                  ? 'border-info text-info-text font-bold'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
              }`}
            >
              <Receipt size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('denom_tab_receipt')}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => { void vm.handleCopyWhatsApp(); }}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 mb-2 sm:mb-1 rounded-lg text-xs font-semibold bg-success hover:opacity-90 text-on-success border border-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            {vm.copied ? (
              <Check size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Copy size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{vm.copied ? tUi('denom_copied') : tUi('denom_whatsapp_summary')}</span>
          </button>
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            if (!entry) {
              const rawVal = dateInputRef.current?.value ?? selectedDate;
              const isInvalid = Boolean(dateInputRef.current && !dateInputRef.current.validity.valid);
              if (isInvalid || !/^\d{4}-\d{2}-\d{2}$/.test(rawVal) || rawVal > todayIst) {
                e.preventDefault();
                setDateError(rawVal > todayIst ? tUi('err_settlement_date_future') : tUi('err_settlement_date_invalid'));
                dateInputRef.current?.focus();
                return;
              }
              setDateError(null);
            }
            void vm.submitHandover(e);
          }}
        >
          <div className="p-4 sm:p-6 max-h-[65vh] overflow-y-auto space-y-4">
            {vm.isPendingCloseConfirm ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning bg-warning-bg p-3.5 text-xs text-warning-text"
              >
                <div>
                  <strong className="block">{tUi('unsaved_changes_title')}</strong>
                  <span>{tUi('unsaved_changes_desc')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => vm.setIsPendingCloseConfirm(false)}
                    className="min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card text-text-primary font-semibold"
                  >
                    {tUi('keep_editing')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      vm.setIsPendingCloseConfirm(false);
                      onClose();
                    }}
                    className="min-h-11 px-3 py-1.5 rounded-lg bg-danger text-on-danger font-semibold"
                  >
                    {tUi('discard_and_close')}
                  </button>
                </div>
              </div>
            ) : null}

            {!entry && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-info bg-info-bg p-3.5">
                <div>
                  <label htmlFor="denom-shift-select" className="block text-xs font-semibold text-info-text mb-1">
                    {tUi('shift')}
                  </label>
                  <select
                    id="denom-shift-select"
                    value={selectedShift}
                    onChange={(e) => setSelectedShift(e.target.value)}
                    className="w-full min-h-11 rounded-lg border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    {shiftChoices.length === 0 ? (
                      <option value="">{tUi('no_shifts_configured')}</option>
                    ) : (
                      shiftChoices.map((shiftName) => (
                        <option key={shiftName} value={shiftName}>
                          {shiftName}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor="denom-settlement-date" className="block text-xs font-semibold text-info-text mb-1">
                    {tUi('date_label')}
                  </label>
                  <input
                    ref={dateInputRef}
                    id="denom-settlement-date"
                    type="date"
                    max={todayIst}
                    value={selectedDate}
                    aria-invalid={Boolean(dateError)}
                    aria-describedby={dateError ? 'denom-settlement-date-err' : undefined}
                    onChange={(e) => { setSelectedDate(e.target.value); if (dateError) setDateError(null); }}
                    className={`w-full min-h-11 rounded-lg border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${dateError ? 'border-danger' : 'border-border'}`}
                  />
                  {dateError ? (
                    <p id="denom-settlement-date-err" role="alert" className="mt-1 text-xs font-medium text-danger-text">
                      {dateError}
                    </p>
                  ) : null}
                </div>
              </div>
            )}

            {vm.activeTab === 'counter' ? (
              <ManagerAccountsDailySettlementDenominationCounterTab
                form={vm.form}
                counts={vm.counts}
                totalPhysicalCash={vm.totalPhysicalCash}
                expectedCashRupees={vm.expectedCashRupees}
                discrepancy={vm.discrepancy}
                retainedFloat={vm.retainedFloat}
                handoverAmount={vm.handoverAmount}
                onCountChange={vm.handleCountChange}
                onReset={vm.handleResetCounts}
              />
            ) : (
              <ManagerAccountsDailySettlementHandoverReceiptTab
                entry={entry}
                branchLabel={branchLabel}
                counts={vm.counts}
                totalPhysicalCash={vm.totalPhysicalCash}
                discrepancy={vm.discrepancy}
                handoverAmount={vm.handoverAmount}
                retainedFloat={vm.retainedFloat}
                managerName={vm.managerName}
                ownerName={vm.ownerName}
                onCopyWhatsApp={() => { void vm.handleCopyWhatsApp(); }}
                onPrintReceipt={() => window.print()}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 p-4 sm:p-5 border-t border-border bg-surface-highlight print:hidden">
            <button
              type="button"
              onClick={vm.requestClose}
              disabled={vm.isSubmitting}
              className="min-h-11 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-50"
            >
              {tUi('cancel')}
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              >
                <Printer size={18} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('denom_print_slip')}</span>
              </button>
              <button
                type="submit"
                disabled={vm.isSubmitting}
                className="inline-flex min-h-11 min-w-52 items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-success hover:opacity-90 text-on-success text-xs font-bold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {vm.isSubmitting ? (
                  <>
                    <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
                    <span>{tUi('denom_submitting_btn')}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{tUi('denom_confirm_btn', { amount: fmt(vm.handoverAmount) })}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ManagerAccountsDailySettlementDenominationAndHandoverModal;
