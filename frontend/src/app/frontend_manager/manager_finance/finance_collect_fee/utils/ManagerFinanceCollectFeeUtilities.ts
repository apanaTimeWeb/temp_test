
/** Converts integer paise amounts to major rupee units when positive. */
export function paiseToRupees(paiseAmount: number): number {
  return paiseAmount > 0 ? paiseAmount / 100 : 0;
}

/** Formats integer or major-unit INR amounts using Intl.NumberFormat. */
export function formatCollectFeeInr(amount: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);
}

/** Returns the localized INR currency symbol without literal glyphs in JSX. */
export function getCollectFeeCurrencySymbol(): string {
  return formatCollectFeeInr(0, false).replace(/[0-9.,\s]/g, '') || 'INR';
}

/** Masks a phone number for finance preview surfaces; not suitable for identity matching. */
export function maskManagerCollectFeePhone(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
  if (!digits) return '—';
  if (digits.length < 4) return '••••';
  return `${digits.slice(0, 2)}••••${digits.slice(-2)}`;
}

export interface BillingPeriodCalculation {
  billingMonth: string;
  startDateFormatted: string;
  endDateFormatted: string;
  coverageLabel: string;
  nextDueDateFormatted: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function getCurrentIstYearMonth(): { year: number; monthIndex: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date()).split('-');
  return { year: Number(parts[0]), monthIndex: Number(parts[1]) - 1 };
}

export function calculateBillingCycleInfo(startYearMonth: string, durationMonths = 1): BillingPeriodCalculation {
  let year: number;
  let monthIndex: number;

  if (startYearMonth && /^\d{4}-\d{2}$/.test(startYearMonth)) {
    const parts = startYearMonth.split('-');
    year = Number(parts[0]);
    monthIndex = Number(parts[1]) - 1;
  } else {
    const ist = getCurrentIstYearMonth();
    year = ist.year;
    monthIndex = ist.monthIndex;
  }

  const numMonths = Math.max(1, Math.min(36, Number(durationMonths) || 1));
  const startDate = new Date(year, monthIndex, 1);
  const endDate = new Date(year, monthIndex + numMonths, 0);
  const nextDueDate = new Date(year, monthIndex + numMonths, 1);

  const formatShortDate = (d: Date) => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = MONTH_NAMES[d.getMonth()].slice(0, 3);
    const yr = d.getFullYear();
    return `${day} ${month} ${yr}`;
  };

  const monthLabel = `${MONTH_NAMES[startDate.getMonth()]} ${startDate.getFullYear()}`;
  const startFmt = formatShortDate(startDate);
  const endFmt = formatShortDate(endDate);
  const nextDueFmt = formatShortDate(nextDueDate);

  const coverageLabel = numMonths === 1 
    ? `${startFmt} – ${endFmt} (1 Month)`
    : `${startFmt} – ${endFmt} (${numMonths} Months)`;

  return {
    billingMonth: monthLabel,
    startDateFormatted: startFmt,
    endDateFormatted: endFmt,
    coverageLabel,
    nextDueDateFormatted: nextDueFmt,
  };
}

export function getAvailableBillingMonths(count = 6): Array<{ id: string; label: string }> {
  const result: Array<{ id: string; label: string }> = [];
  const ist = getCurrentIstYearMonth();

  // 1 month past (for backlog)
  const pastDate = new Date(ist.year, ist.monthIndex - 1, 1);
  const pastKey = `${pastDate.getFullYear()}-${String(pastDate.getMonth() + 1).padStart(2, '0')}`;
  result.push({
    id: pastKey,
    label: `${MONTH_NAMES[pastDate.getMonth()]} ${pastDate.getFullYear()} (Previous Month / Backlog)`,
  });

  // current month and future months
  for (let i = 0; i < count; i++) {
    const d = new Date(ist.year, ist.monthIndex + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const name = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
    const tag = i === 0 ? ' (Current Month)' : i === 1 ? ' (Next Month)' : '';
    result.push({ id: key, label: `${name}${tag}` });
  }

  return result;
}
