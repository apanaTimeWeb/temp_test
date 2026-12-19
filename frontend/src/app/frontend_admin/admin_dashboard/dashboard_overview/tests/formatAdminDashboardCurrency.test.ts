import {
  convertMinorToMajor,
  formatAdminDashboardCurrency,
  formatAdminDashboardCurrencyMinor,
  getCurrencySubunitDivisor,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { describe, expect, it } from 'vitest';

describe('formatAdminDashboardCurrency utilities', () => {
  it('resolves ISO 4217 minor-unit divisors correctly', () => {
    expect(getCurrencySubunitDivisor('INR')).toBe(100);
    expect(getCurrencySubunitDivisor('USD')).toBe(100);
    expect(getCurrencySubunitDivisor('JPY')).toBe(1);
    expect(getCurrencySubunitDivisor('KRW')).toBe(1);
    expect(getCurrencySubunitDivisor('KWD')).toBe(1000);
    expect(getCurrencySubunitDivisor('invalid')).toBe(100);
  });

  it('converts string and numeric minor units to major units safely', () => {
    expect(convertMinorToMajor('250000', 'INR')).toBe(2500);
    expect(convertMinorToMajor(1500, 'JPY')).toBe(1500);
    expect(convertMinorToMajor('12500', 'KWD')).toBe(12.5);
    expect(convertMinorToMajor(null, 'INR')).toBe(0);
    expect(convertMinorToMajor('not-a-number', 'USD')).toBe(0);
    expect(convertMinorToMajor(0, 'INR')).toBe(0);
  });

  it('formats major and minor amounts across locales and currencies', () => {
    expect(formatAdminDashboardCurrency(1500, 'en', 'USD')).toContain('$1,500');
    expect(formatAdminDashboardCurrencyMinor('250000', 'en', 'INR')).toContain('2,500');
    expect(formatAdminDashboardCurrencyMinor('5000', 'en', 'JPY')).toContain('5,000');
    expect(formatAdminDashboardCurrencyMinor('25000', 'hi', 'INR')).toContain('250');
    expect(formatAdminDashboardCurrencyMinor(undefined, 'en', 'INR')).toContain('0');
  });
});
