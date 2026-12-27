import { formatRenewalsCsvMajorAmount, sanitizeManagerRenewalsCsvCell } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsCsv';
import { formatRenewalMinorInr } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { describe,expect,it } from 'vitest';

describe('ManagerFinanceRenewalsCsv', () => {
  it('neutralizes spreadsheet formula prefixes, including leading whitespace/control characters', () => {
    for (const value of ['=1+1', '+cmd', '-1+2', '@SUM(A1:A2)', '  =1+1', '\t=1+1', '\uFEFF=1+1']) {
      expect(sanitizeManagerRenewalsCsvCell(value)).toMatch(/^"'/);
    }
  });
  it('preserves ordinary values and correctly escapes CSV quotes', () => {
    expect(sanitizeManagerRenewalsCsvCell('Ada Lovelace')).toBe('"Ada Lovelace"');
    expect(sanitizeManagerRenewalsCsvCell('O"Brien, Jr')).toBe('"O""Brien, Jr"');
    expect(sanitizeManagerRenewalsCsvCell('')).toBe('""');
  });
  it('formats minor-unit paise accurately without rounding or raw paise leakage', () => {
    expect(formatRenewalsCsvMajorAmount(120050)).toBe('1200.50');
    expect(formatRenewalsCsvMajorAmount(120000)).toBe('1200.00');
    expect(formatRenewalMinorInr(120050)).toContain('1,200.50');
  });
});
