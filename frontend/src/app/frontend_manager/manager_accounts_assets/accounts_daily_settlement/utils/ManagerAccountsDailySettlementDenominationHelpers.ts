export interface DenominationCounts {
  n500: number;
  n200: number;
  n100: number;
  n50: number;
  n20: number;
  n10: number;
  coins: number;
}

export function formatInrRupees(rupees: number, locale = 'en-IN', currencyCode = 'INR'): string {
  if (!Number.isFinite(rupees)) return '—';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(rupees);
}

/** Converts minor-unit closing balance to exact major units without premature integer rounding. */
export function closingBalanceToMajorRupees(minorAmount?: number | null): number {
  if (minorAmount == null || !Number.isFinite(minorAmount)) return 0;
  return minorAmount / 100;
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
