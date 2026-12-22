import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import {
  formatInrRupees,
  type DenominationCounts,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';

export type HandoverSummaryTranslator = (key: string, values?: Record<string, string | number>) => string;

const DEFAULT_WA_EN: Readonly<Record<string, string>> = {
  wa_title: '*DAILY CASH HANDOVER & SETTLEMENT RECEIPT*',
  wa_default_shift: 'Daily Shift',
  wa_branch: 'Branch: {branch}',
  wa_date_shift: 'Date: {date} | Shift: {shift}',
  wa_denom_heading: '*Denomination Breakdown:*',
  wa_denom_line: '- {amount} x {count} = {subtotal}',
  wa_coins_line: '- Coins = {amount}',
  wa_total_cash: '*Total Cash in Drawer:* {amount}',
  wa_expected_cash: '*Expected Cash:* {amount}',
  wa_discrepancy: '*Discrepancy:* {text}',
  wa_disc_match: '{amount} (Exact Match)',
  wa_disc_surplus: '+{amount} (Surplus)',
  wa_disc_shortage: '-{amount} (Shortage)',
  wa_handover: '*Handed Over to Owner:* {amount}',
  wa_retained_float: '*Retained Drawer Float (Tomorrow):* {amount}',
  wa_handed_by: 'Handed By: {name}',
  wa_received_by: 'Received By: {name}',
  wa_status_verified: 'Status: Verified & Balanced',
  wa_status_flagged: 'Status: Discrepancy Flagged',
};

function defaultTranslate(key: string, values?: Record<string, string | number>): string {
  const template = DEFAULT_WA_EN[key] ?? key;
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (_m, k: string) => String(values[k] ?? ''));
}

export function buildWhatsAppHandoverSummary(params: {
  entry?: Entry | null;
  counts: DenominationCounts;
  totalPhysicalCash: number;
  expectedCashRupees: number;
  discrepancy: number;
  handoverAmount: number;
  retainedFloat: number;
  managerName: string;
  ownerName: string;
  branchLabel?: string;
  locale?: string;
  t?: HandoverSummaryTranslator;
}): string {
  const {
    entry,
    counts,
    totalPhysicalCash,
    expectedCashRupees,
    discrepancy,
    handoverAmount,
    retainedFloat,
    managerName,
    ownerName,
    branchLabel,
    locale = 'en-IN',
    t = defaultTranslate,
  } = params;
  const shift = entry?.shift?.trim() || t('wa_default_shift');
  const rawDate = entry?.settlementDate ? new Date(`${entry.settlementDate}T00:00:00Z`) : new Date();
  const formattedDate = Number.isNaN(rawDate.getTime())
    ? new Date().toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })
    : rawDate.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const fmt = (val: number) => formatInrRupees(val, locale);
  const discText =
    discrepancy === 0
      ? t('wa_disc_match', { amount: fmt(0) })
      : discrepancy > 0
      ? t('wa_disc_surplus', { amount: fmt(discrepancy) })
      : t('wa_disc_shortage', { amount: fmt(Math.abs(discrepancy)) });

  const headerLines = [
    t('wa_title'),
    ...(branchLabel?.trim() ? [t('wa_branch', { branch: branchLabel.trim() })] : []),
    t('wa_date_shift', { date: formattedDate, shift }),
  ];

  return [
    ...headerLines,
    '------------------------',
    t('wa_denom_heading'),
    t('wa_denom_line', { amount: fmt(500), count: counts.n500, subtotal: fmt(counts.n500 * 500) }),
    t('wa_denom_line', { amount: fmt(200), count: counts.n200, subtotal: fmt(counts.n200 * 200) }),
    t('wa_denom_line', { amount: fmt(100), count: counts.n100, subtotal: fmt(counts.n100 * 100) }),
    t('wa_denom_line', { amount: fmt(50), count: counts.n50, subtotal: fmt(counts.n50 * 50) }),
    t('wa_denom_line', { amount: fmt(20), count: counts.n20, subtotal: fmt(counts.n20 * 20) }),
    t('wa_denom_line', { amount: fmt(10), count: counts.n10, subtotal: fmt(counts.n10 * 10) }),
    t('wa_coins_line', { amount: fmt(counts.coins) }),
    '------------------------',
    t('wa_total_cash', { amount: fmt(totalPhysicalCash) }),
    t('wa_expected_cash', { amount: fmt(expectedCashRupees) }),
    t('wa_discrepancy', { text: discText }),
    '------------------------',
    t('wa_handover', { amount: fmt(handoverAmount) }),
    t('wa_retained_float', { amount: fmt(retainedFloat) }),
    t('wa_handed_by', { name: managerName || '—' }),
    t('wa_received_by', { name: ownerName || '—' }),
    discrepancy === 0 ? t('wa_status_verified') : t('wa_status_flagged'),
  ].join('\n');
}
