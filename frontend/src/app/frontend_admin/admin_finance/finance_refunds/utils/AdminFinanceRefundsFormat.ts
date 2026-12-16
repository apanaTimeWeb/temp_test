import type { Locale } from 'date-fns';
import { format,parseISO } from 'date-fns';
import { enGB } from 'date-fns/locale/en-GB';
import { enIN } from 'date-fns/locale/en-IN';
import { enUS } from 'date-fns/locale/en-US';
import { hi } from 'date-fns/locale/hi';

/** Keep locale detection local so this formatter remains independently portable. */
const ADMIN_FINANCE_DEFAULT_LOCALE = 'en-IN';

function getAdminFinanceLocale(): string {
  if (typeof document === 'undefined') return ADMIN_FINANCE_DEFAULT_LOCALE;
  if (document.documentElement.lang) return document.documentElement.lang;
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language;
  return ADMIN_FINANCE_DEFAULT_LOCALE;
}

function getAdminFinanceDateFnsLocale(): Locale {
  const language = getAdminFinanceLocale().toLowerCase();
  if (language === 'hi' || language.startsWith('hi-')) return hi;
  if (language === 'en-gb' || language.startsWith('en-gb-')) return enGB;
  if (language === 'en-us' || language.startsWith('en-us-')) return enUS;
  return enIN;
}

export function formatCurrency(amountMinor: number, currency: string, locale: string): string {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) throw new RangeError('Finance currency amounts must be safe nonnegative integers in minor units.');
  const safeMinor = amountMinor;
  const fractionDigits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(safeMinor / (10 ** fractionDigits));
}

/** API-record formatter: absent currency/unit metadata is unknown, never silently treated as INR or paise. */
export function formatAdminFinanceApiAmount(amount: number, currencyCode: string | undefined, amountUnit: 'minor' | 'major' | undefined): string {
  if (!currencyCode || !/^[A-Z]{3}$/.test(currencyCode) || !Number.isFinite(amount) || amount < 0 || amountUnit === undefined) return '—';
  const locale = getAdminFinanceLocale();
  if (amountUnit === 'minor') {
    if (!Number.isSafeInteger(amount)) return '—';
    return formatCurrency(amount, currencyCode, locale);
  }
  return new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode }).format(amount);
}

export function resolveRefundFractionDigits(currencyCode = 'INR', locale = getAdminFinanceLocale()): number {
  const safeCurrency = currencyCode && /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export function resolveRefundMajorAmount(
  amount: number,
  currencyCode: string | undefined,
  amountUnit: 'minor' | 'major' | undefined,
): number {
  if (!Number.isFinite(amount)) return 0;
  if (amountUnit === 'minor') {
    const digits = resolveRefundFractionDigits(currencyCode ?? 'INR');
    return amount / (10 ** digits);
  }
  return amount;
}

export function formatRefundMajorAmount(
  amountMajor: number,
  currencyCode = 'INR',
  decimals?: number,
): string {
  const locale = getAdminFinanceLocale();
  const safeCurrency = currencyCode && /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const opts: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: safeCurrency,
  };
  if (typeof decimals === 'number') {
    opts.minimumFractionDigits = decimals;
    opts.maximumFractionDigits = decimals;
  }
  return new Intl.NumberFormat(locale, opts).format(safeAmount);
}

export function parseAdminFinanceDisplayDate(dateStr: string): Date {
  // Date-only contract values represent calendar dates, not UTC instants. parseISO keeps them local.
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? parseISO(dateStr) : new Date(dateStr);
}

function toLocalCalendarIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function computeRefundTimeWindowBounds(
  timeRange: 'all' | 'today' | 'this_week' | 'this_month' | 'custom',
  customStartDate?: string,
  customEndDate?: string,
): { dateFrom?: string; dateTo?: string } {
  const now = new Date();
  if (timeRange === 'today') {
    const todayIso = toLocalCalendarIsoDate(now);
    return { dateFrom: todayIso, dateTo: todayIso };
  }
  if (timeRange === 'this_week') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    return { dateFrom: toLocalCalendarIsoDate(start), dateTo: toLocalCalendarIsoDate(now) };
  }
  if (timeRange === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { dateFrom: toLocalCalendarIsoDate(start), dateTo: toLocalCalendarIsoDate(now) };
  }
  if (timeRange === 'custom') {
    return {
      dateFrom: customStartDate?.trim() || undefined,
      dateTo: customEndDate?.trim() || undefined,
    };
  }
  return {};
}

export function matchesAdminFinanceRefundDateRange(
  rawDate: string | undefined,
  timeRange: 'all' | 'today' | 'this_week' | 'this_month' | 'custom',
  customStartDate?: string,
  customEndDate?: string,
): boolean {
  if (timeRange === 'all') return true;
  if (!rawDate) return false;
  const parsed = parseAdminFinanceDisplayDate(rawDate);
  if (Number.isNaN(parsed.getTime())) return false;
  const recordDay = toLocalCalendarIsoDate(parsed);
  const { dateFrom, dateTo } = computeRefundTimeWindowBounds(timeRange, customStartDate, customEndDate);
  if (dateFrom && recordDay < dateFrom) return false;
  if (dateTo && recordDay > dateTo) return false;
  return true;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = parseAdminFinanceDisplayDate(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, 'PP', { locale: getAdminFinanceDateFnsLocale() });
}
