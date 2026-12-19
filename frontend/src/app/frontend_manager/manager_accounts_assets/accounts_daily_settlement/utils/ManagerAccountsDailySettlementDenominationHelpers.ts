import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';

export interface DenominationCounts {
  n500: number;
  n200: number;
  n100: number;
  n50: number;
  n20: number;
  n10: number;
  coins: number;
}

export function formatInrRupees(rupees: number, locale = 'en-IN'): string {
  if (!Number.isFinite(rupees)) return '—';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
}

/** Converts minor-unit closing balance to whole major INR units for denomination counting. */
export function closingBalanceToMajorRupees(minorAmount?: number | null): number {
  return minorAmount != null && Number.isFinite(minorAmount) ? Math.round(minorAmount / 100) : 0;
}

export const DENOMINATIONS = [
  { key: 'n500', value: 500, badge: formatInrRupees(500), label: `${formatInrRupees(500)} Note` },
  { key: 'n200', value: 200, badge: formatInrRupees(200), label: `${formatInrRupees(200)} Note` },
  { key: 'n100', value: 100, badge: formatInrRupees(100), label: `${formatInrRupees(100)} Note` },
  { key: 'n50', value: 50, badge: formatInrRupees(50), label: `${formatInrRupees(50)} Note` },
  { key: 'n20', value: 20, badge: formatInrRupees(20), label: `${formatInrRupees(20)} Note` },
  { key: 'n10', value: 10, badge: formatInrRupees(10), label: `${formatInrRupees(10)} Note` },
  {
    key: 'coins',
    value: 1,
    badge: `${formatInrRupees(1).slice(0, 1)}Coins`,
    label: `Coins (${formatInrRupees(5)} / ${formatInrRupees(2)} / ${formatInrRupees(1)})`,
  },
] as const;

export const CURRENCY_SYMBOL_TEXT = formatInrRupees(0).replace(/[0-9.,\s]/g, '');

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
  } = params;
  const shift = entry?.shift?.trim() || 'Daily Shift';
  const rawDate = entry?.settlementDate ? new Date(`${entry.settlementDate}T00:00:00Z`) : new Date();
  const formattedDate = Number.isNaN(rawDate.getTime())
    ? new Date().toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })
    : rawDate.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const fmt = (val: number) => formatInrRupees(val, locale);
  const discText =
    discrepancy === 0
      ? `${fmt(0)} (Exact Match)`
      : discrepancy > 0
      ? `+${fmt(discrepancy)} (Surplus)`
      : `-${fmt(Math.abs(discrepancy))} (Shortage)`;

  const headerLines = [
    '*DAILY CASH HANDOVER & SETTLEMENT RECEIPT*',
    ...(branchLabel?.trim() ? [`Branch: ${branchLabel.trim()}`] : []),
    `Date: ${formattedDate} | Shift: ${shift}`,
  ];

  return [
    ...headerLines,
    '------------------------',
    '*Denomination Breakdown:*',
    `- ${fmt(500)} x ${counts.n500} = ${fmt(counts.n500 * 500)}`,
    `- ${fmt(200)} x ${counts.n200} = ${fmt(counts.n200 * 200)}`,
    `- ${fmt(100)} x ${counts.n100} = ${fmt(counts.n100 * 100)}`,
    `- ${fmt(50)} x ${counts.n50} = ${fmt(counts.n50 * 50)}`,
    `- ${fmt(20)} x ${counts.n20} = ${fmt(counts.n20 * 20)}`,
    `- ${fmt(10)} x ${counts.n10} = ${fmt(counts.n10 * 10)}`,
    `- Coins = ${fmt(counts.coins)}`,
    '------------------------',
    `*Total Cash in Drawer:* ${fmt(totalPhysicalCash)}`,
    `*Expected Cash:* ${fmt(expectedCashRupees)}`,
    `*Discrepancy:* ${discText}`,
    '------------------------',
    `*Handed Over to Owner:* ${fmt(handoverAmount)}`,
    `*Retained Drawer Float (Tomorrow):* ${fmt(retainedFloat)}`,
    `Handed By: ${managerName || '—'}`,
    `Received By: ${ownerName || '—'}`,
    discrepancy === 0 ? 'Status: Verified & Balanced' : 'Status: Discrepancy Flagged',
  ].join('\n');
}
