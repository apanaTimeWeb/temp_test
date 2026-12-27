// RESPONSIBILITY: Pure zero-business ISO-4217 currency dropdown options shared across forms.

export interface CoreCurrencyOption {
  readonly code: string;
  readonly label: string;
}

export const CORE_CURRENCY_OPTIONS: readonly CoreCurrencyOption[] = [
  { code: 'INR', label: 'INR (₹ Indian Rupee)' },
  { code: 'USD', label: 'USD ($ US Dollar)' },
  { code: 'EUR', label: 'EUR (€ Euro)' },
  { code: 'GBP', label: 'GBP (£ British Pound)' },
  { code: 'AED', label: 'AED (UAE Dirham)' },
  { code: 'SGD', label: 'SGD (S$ Singapore Dollar)' },
  { code: 'AUD', label: 'AUD (A$ Australian Dollar)' },
  { code: 'CAD', label: 'CAD (C$ Canadian Dollar)' },
] as const;

export function hasCoreCurrencyOption(code: string | null | undefined): boolean {
  if (!code) return false;
  const upper = code.trim().toUpperCase();
  return CORE_CURRENCY_OPTIONS.some((item) => item.code === upper);
}
