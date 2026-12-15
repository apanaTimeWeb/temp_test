function resolveFinanceLocale(): string {
  if (typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('hi')) {
    return 'hi-IN';
  }
  return 'en-IN';
}

export function formatAdminFinanceSecurityDepositsCurrency(
  amountMajor: number,
  decimals = 0,
  currency = 'INR',
): string {
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const safeCurrency = currency && /^[A-Z]{3}$/.test(currency) ? currency : 'INR';
  return new Intl.NumberFormat(resolveFinanceLocale(), {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}
