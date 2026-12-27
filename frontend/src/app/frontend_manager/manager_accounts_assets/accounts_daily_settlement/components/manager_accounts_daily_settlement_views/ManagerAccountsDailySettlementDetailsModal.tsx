'use client';
// RESPONSIBILITY: Renders shift reconciliation details modal with exact backend cash drawer formula, variance fields, and focus trap.

import { useManagerAccountsDailySettlementDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementDialogA11y';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDisplayValue';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import {
  AlertTriangle, Building2, CheckCircle2, Clock, Coins, Printer, QrCode, Scale, ShieldCheck, TrendingDown, X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

export interface ManagerAccountsDailySettlementDetailsModalProps {
  isOpen: boolean;
  entry: Entry | null;
  dateScopeLabel: string;
  formatCurrency: (val: number, currencyCode?: string) => string;
  onClose: () => void;
  onSettleShift?: (shiftName: string) => void;
}

export function ManagerAccountsDailySettlementDetailsModal({
  isOpen, entry, dateScopeLabel, formatCurrency, onClose, onSettleShift,
}: ManagerAccountsDailySettlementDetailsModalProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const active = isOpen && Boolean(entry);

  useModalScrollLock(active);
  useManagerAccountsDailySettlementDialogA11y(active, dialogRef, onClose, { initialFocusRef: closeBtnRef });

  if (!isOpen || !entry) return null;

  const isSettled = entry.status === 'settled';
  const isVariance = entry.status === 'variance';
  const currency = entry.currency;
  const fmtMoney = (val: number) => (currency ? formatCurrency(val, currency) : '—');
  const totalCollections =
    entry.cashCollected +
    entry.upiCollected +
    (entry.cardCollected ?? 0) +
    (entry.bankCollected ?? 0);
  const badgeClasses = isSettled
    ? 'bg-success-bg text-success-text border-success'
    : isVariance
    ? 'bg-danger-bg text-danger-text border-danger'
    : 'bg-warning-bg text-warning-text border-warning';
  const statusText = isSettled
    ? tUi('details_verified_closed')
    : isVariance ? tUi('details_discrepancy_flagged') : tUi('details_pending_verification');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settlement-details-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-page/80 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 max-h-screen overflow-y-auto"
      >
        <div className="flex items-start justify-between border-b border-border pb-3 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${badgeClasses}`}>
              <Scale size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary">
                  {tUi('details_scope_badge', { scope: dateScopeLabel })}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase border ${badgeClasses}`}>{statusText}</span>
              </div>
              <h2 id="settlement-details-title" className="text-base font-bold text-text-primary mt-1">
                {tUi('details_title', { shift: entry.shift })}
              </h2>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            aria-label={tUi('close_dialog')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-surface-highlight border border-border">
          <span className="text-xs text-text-secondary font-medium">{tUi('details_reconciliation_status')}</span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${badgeClasses}`}>
            {isSettled ? <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /> : isVariance ? <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" /> : <Clock size={18} strokeWidth={2} aria-hidden="true" />}
            <span>
              {isSettled
                ? tUi('details_settled_by', { name: displayValue(entry.settledBy) })
                : isVariance ? tUi('details_discrepancy_flagged') : tUi('details_awaiting_count')}
            </span>
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tUi('details_cash_flow_summary')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
              <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium"><Building2 size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('details_opening_float')}</span></span>
              <p className="font-semibold text-text-primary font-mono text-sm">{fmtMoney(entry.openingBalance)}</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
              <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium"><Coins size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /><span>{tUi('details_cash_collected')}</span></span>
              <p className="font-semibold text-success-text font-mono text-sm">{fmtMoney(entry.cashCollected)}</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
              <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium"><QrCode size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" /><span>{tUi('details_upi_collected')}</span></span>
              <p className="font-semibold text-info-text font-mono text-sm">{fmtMoney(entry.upiCollected)}</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
              <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium"><TrendingDown size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" /><span>{tUi('details_expenses_paid')}</span></span>
              <p className="font-semibold text-danger-text font-mono text-sm">{fmtMoney(entry.expenses)}</p>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-primary-subtle border border-border space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="font-bold text-text-primary block">{tUi('details_expected_closing')}</span>
              <span className="text-text-secondary">{tUi('details_expected_formula')}</span>
            </div>
            <span className="text-lg font-bold font-mono text-text-primary">{fmtMoney(entry.closingBalance)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
            <span className="text-text-secondary">{tUi('details_total_collections')}</span>
            <span className="font-semibold font-mono text-text-primary">{fmtMoney(totalCollections)}</span>
          </div>
          {entry.actualHandoverCashMinor !== undefined ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">{tUi('details_actual_handover')}</span>
              <span className="font-semibold font-mono text-text-primary">{fmtMoney(entry.actualHandoverCashMinor)}</span>
            </div>
          ) : null}
          {entry.retainedFloatMinor !== undefined && entry.retainedFloatMinor > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">{tUi('denom_retained_float_label')}</span>
              <span className="font-semibold font-mono text-text-primary">{fmtMoney(entry.retainedFloatMinor)}</span>
            </div>
          ) : null}
          {entry.differenceMinor !== undefined ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">{tUi('details_difference')}</span>
              <span className={`font-semibold font-mono ${entry.differenceMinor === 0 ? 'text-success-text' : entry.differenceMinor > 0 ? 'text-warning-text' : 'text-danger-text'}`}>
                {fmtMoney(entry.differenceMinor)}
              </span>
            </div>
          ) : null}
        </div>

        {(entry.bankReferenceNumber || entry.managerNotes) ? (
          <div className="grid grid-cols-1 gap-2 rounded-xl bg-surface-highlight border border-border p-3 text-xs">
            <div><span className="text-text-secondary font-medium">{tUi('details_bank_ref')}: </span><span className="text-text-primary font-mono">{displayValue(entry.bankReferenceNumber)}</span></div>
            <div><span className="text-text-secondary font-medium">{tUi('details_manager_notes')}: </span><span className="text-text-primary">{displayValue(entry.managerNotes)}</span></div>
          </div>
        ) : null}

        <div className="p-3 rounded-xl bg-surface-highlight border border-border text-xs text-text-secondary leading-relaxed flex items-start gap-2">
          <ShieldCheck size={18} strokeWidth={2} className="text-primary-text shrink-0 mt-0.5" aria-hidden="true" />
          <span>{tUi('details_audit_note')}</span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('details_print_voucher')}</span>
          </button>
          <div className="flex items-center gap-2 justify-end flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
            >
              {tUi('details_close')}
            </button>
            {!isSettled && onSettleShift && (
              <button
                type="button"
                onClick={() => { onClose(); onSettleShift(entry.shift); }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-success hover:opacity-90 text-on-success text-xs font-semibold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all"
              >
                <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('details_settle_this_shift')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsDailySettlementDetailsModal;
