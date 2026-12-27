/** Feature-local currency formatters; persisted money is integer minor units. */
export function formatManagerAssetsMaintenanceCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  if (!Number.isFinite(amountMinor)) return '—';
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode });
  const divisor = 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2);
  return formatter.format(amountMinor / divisor);
}

/** Parses a major-unit decimal string or finite number into exact integer minor units without float multiplication. */
export function parseManagerAssetsMaintenanceDecimalToMinor(amountMajor: string | number, digits = 2): number {
  const raw = typeof amountMajor === 'number'
    ? (Number.isFinite(amountMajor) ? (/[eE]/.test(String(amountMajor)) ? amountMajor.toFixed(digits + 2) : String(amountMajor)) : '')
    : amountMajor.trim();
  if (!raw) throw new RangeError('Amount must be a finite number.');
  const neg = raw.startsWith('-');
  const unsigned = raw.replace(/^[+-]/, '').trim();
  const match = /^(\d+)(?:\.(\d*))?$/.exec(unsigned);
  if (!match) throw new RangeError('Amount must be a valid decimal value.');
  const whole = match[1];
  const fracRaw = match[2] ?? '';
  const fracPadded = fracRaw.padEnd(digits + 1, '0');
  const kept = digits > 0 ? fracPadded.slice(0, digits) : '';
  const roundDigit = Number(fracPadded[digits] ?? '0');
  const scaled = BigInt(`${whole}${kept}` || '0') + (roundDigit >= 5 ? 1n : 0n);
  const signed = neg ? -scaled : scaled;
  if (signed > BigInt(Number.MAX_SAFE_INTEGER) || signed < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError('Amount exceeds safe integer range.');
  }
  return Number(signed);
}

/** Converts explicitly major-unit user input into integer minor units. */
export function toManagerAssetsMaintenanceMinorUnits(amountMajor: number, currencyCode: string, locale: string): number {
  if (!Number.isFinite(amountMajor)) throw new RangeError('Amount must be a finite number.');
  const digits = new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode }).resolvedOptions().maximumFractionDigits ?? 2;
  return parseManagerAssetsMaintenanceDecimalToMinor(amountMajor, digits);
}
