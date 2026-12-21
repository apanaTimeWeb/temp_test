import { buildWhatsAppHandoverSummary } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementWhatsApp';
import hiMessages from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/locales/manager_accounts_daily_settlement_domain_hi.json';
import { formatManagerDailySettlementCurrency,toManagerDailySettlementMinorUnits } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementFormatting';
import { describe,expect,it } from 'vitest';

describe('ManagerAccountsDailySettlementFormatting', () => {
  it('formats integer minor units as currency', () => {
    expect(formatManagerDailySettlementCurrency(123400, 'INR', 'en-IN')).toContain('1,234');
  });

  it('converts entered major units to minor units', () => {
    expect(toManagerDailySettlementMinorUnits(12.34, 'INR', 'en-IN')).toBe(1234);
  });

  it('respects currency-specific fraction digits', () => {
    expect(formatManagerDailySettlementCurrency(1500, 'JPY', 'ja-JP')).toContain('1,500');
    expect(toManagerDailySettlementMinorUnits(1500, 'JPY', 'ja-JP')).toBe(1500);
    expect(formatManagerDailySettlementCurrency(1234, 'KWD', 'en-US')).toContain('1.234');
    expect(toManagerDailySettlementMinorUnits(1.234, 'KWD', 'en-US')).toBe(1234);
  });

  it('returns a safe placeholder for non-finite display values', () => {
    expect(formatManagerDailySettlementCurrency(Number.NaN, 'INR', 'en-IN')).toBe('—');
  });

  it('localizes WhatsApp handover summary cleanly in Hindi without hardcoded English headers', () => {
    const ui = hiMessages.manager.manager_daily_settlement.ui as Record<string, string>;
    const tHi = (key: string, values?: Record<string, string | number>) =>
      (ui[key] ?? key).replace(/\{(\w+)\}/g, (_m, k: string) => String(values?.[k] ?? ''));
    const text = buildWhatsAppHandoverSummary({
      counts: { n500: 2, n200: 0, n100: 1, n50: 0, n20: 0, n10: 0, coins: 0 },
      totalPhysicalCash: 1100,
      expectedCashRupees: 1100,
      discrepancy: 0,
      handoverAmount: 1100,
      retainedFloat: 0,
      managerName: 'Amit',
      ownerName: 'Rajesh',
      branchLabel: 'Main Branch',
      locale: 'hi-IN',
      t: tHi,
    });
    expect(text).toContain('दैनिक नकद हैंडओवर एवं निपटान रसीद');
    expect(text).toContain('स्थिति: सत्यापित एवं संतुलित');
    expect(text).not.toContain('DAILY CASH HANDOVER');
    expect(text).not.toContain('Exact Match');
  });
});
