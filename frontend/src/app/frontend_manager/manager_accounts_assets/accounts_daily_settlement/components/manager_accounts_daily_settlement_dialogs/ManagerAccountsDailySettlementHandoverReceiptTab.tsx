'use client';
// RESPONSIBILITY: Renders printable cash handover sign-off receipt using real session branch data, semantic tokens, and locale formatting.

import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import {
  DENOMINATIONS,
  formatInrRupees,
  type DenominationCounts,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDisplayValue';
import { Printer, Send } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface ManagerAccountsDailySettlementHandoverReceiptTabProps {
  entry?: Entry | null;
  branchLabel?: string;
  counts: DenominationCounts;
  totalPhysicalCash: number;
  discrepancy: number;
  handoverAmount: number;
  retainedFloat: number;
  managerName: string;
  ownerName: string;
  onCopyWhatsApp: () => void;
  onPrintReceipt: () => void;
}

export function ManagerAccountsDailySettlementHandoverReceiptTab({
  entry,
  branchLabel,
  counts,
  totalPhysicalCash,
  discrepancy,
  handoverAmount,
  retainedFloat,
  managerName,
  ownerName,
  onCopyWhatsApp,
  onPrintReceipt,
}: ManagerAccountsDailySettlementHandoverReceiptTabProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const locale = useLocale();
  const fmt = (val: number) => formatInrRupees(val, locale);
  const formattedDate = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(entry?.settlementDate ? new Date(`${entry.settlementDate}T00:00:00Z`) : new Date());

  return (
    <div className="space-y-4">
      <div
        id="printable-cash-handover-slip"
        className="p-5 sm:p-6 rounded-2xl border-2 border-border bg-card text-text-primary shadow-card font-sans space-y-4"
      >
        <div className="text-center border-b border-border pb-3 space-y-1">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="w-8 h-8 rounded-full bg-success text-on-success font-bold text-xs flex items-center justify-center">
              LO
            </span>
            <h3 className="font-bold text-lg text-text-primary uppercase tracking-tight">
              {tUi('receipt_title')}
            </h3>
          </div>
          {branchLabel ? (
            <p className="text-xs text-text-secondary">
              {tUi('receipt_branch_label')} {branchLabel}
            </p>
          ) : null}
          <p className="text-xs font-mono text-text-secondary">
            {`${tUi('shift')}: ${entry?.shift || tUi('denom_default_shift')} • ${tUi('date_label')}: ${formattedDate}`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-surface-highlight rounded-xl border border-border text-xs">
          <div>
            <span className="text-text-secondary block">{tUi('receipt_total_cash')}</span>
            <strong className="text-base text-text-primary font-mono">{fmt(totalPhysicalCash)}</strong>
          </div>
          <div>
            <span className="text-text-secondary block">{tUi('receipt_discrepancy')}</span>
            <strong className={discrepancy === 0 ? 'text-success-text' : 'text-danger-text'}>
              {discrepancy === 0
                ? tUi('receipt_exact_match', { amount: fmt(0) })
                : tUi('receipt_difference', { amount: fmt(discrepancy) })}
            </strong>
          </div>
          <div className="border-t border-border pt-2">
            <span className="text-text-secondary block">{tUi('receipt_net_handover')}</span>
            <strong className="text-lg text-success-text font-mono font-bold">{fmt(handoverAmount)}</strong>
          </div>
          <div className="border-t border-border pt-2">
            <span className="text-text-secondary block">{tUi('receipt_retained_float')}</span>
            <strong className="text-sm text-text-primary font-mono">{fmt(retainedFloat)}</strong>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider mb-1.5">
            {tUi('receipt_denom_heading')}
          </h4>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-xs text-left border border-border">
              <thead className="bg-surface-highlight text-text-secondary font-semibold border-b border-border whitespace-nowrap">
                <tr>
                  <th className="py-1.5 px-3">{tUi('receipt_col_denomination')}</th>
                  <th className="py-1.5 px-3 text-center">{tUi('receipt_col_count')}</th>
                  <th className="py-1.5 px-3 text-right">{tUi('receipt_col_subtotal')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {DENOMINATIONS.map((d) => {
                  const count = Number(counts?.[d.key] ?? 0);
                  if (count === 0) return null;
                  const labelText =
                    d.key === 'coins'
                      ? tUi('denom_coins_label', { a: fmt(5), b: fmt(2), c: fmt(1) })
                      : tUi('denom_note_label', { amount: fmt(d.value) });
                  return (
                    <tr key={d.key}>
                      <td className="py-1.5 px-3 font-sans">{labelText}</td>
                      <td className="py-1.5 px-3 text-center font-bold">{count}</td>
                      <td className="py-1.5 px-3 text-right">{fmt(count * d.value)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-border">
          <div className="space-y-4">
            <div className="h-10 border-b border-dashed border-border flex items-end">
              <span className="text-xs text-text-secondary italic">{tUi('receipt_sig_digital')}</span>
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{displayValue(managerName)}</p>
              <p className="text-xs text-text-secondary">{tUi('receipt_handed_by_role')}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-10 border-b border-dashed border-border flex items-end">
              <span className="text-xs text-text-secondary italic">{tUi('receipt_sig_ack')}</span>
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">{displayValue(ownerName)}</p>
              <p className="text-xs text-text-secondary">{tUi('receipt_received_by_role')}</p>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-text-secondary pt-2 border-t border-border">
          {tUi('receipt_footer')}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 print:hidden">
        <button
          type="button"
          onClick={onCopyWhatsApp}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-success hover:opacity-90 text-on-success border border-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
        >
          <Send size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('receipt_send_whatsapp')}</span>
        </button>

        <button
          type="button"
          onClick={onPrintReceipt}
          className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary border border-border text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
        >
          <Printer size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('receipt_print_slip')}</span>
        </button>
      </div>
    </div>
  );
}
