/* @vitest-environment jsdom */
// RESPONSIBILITY: Regression tests for billing_revenue_reports (isolation, CSV formula neutralization, phone masking, Rule 71 confirm, scoped query keys).
import { describe, expect, it, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.query_keys';
import { extractBillingRevenueReportsArray } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsEnvelope';
import { displayValue, FormatCurrency, maskSensitivePhone } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsFormatters';
import { downloadOverdueAgingCsv } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsExportUtils';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_billing/billing_revenue_reports');
const readMod = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

function readBlob(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(String(reader.result ?? ''));
    reader.onerror = () => rej(reader.error ?? new Error('FileReader error'));
    reader.readAsText(blob);
  });
}

afterEach(() => { vi.restoreAllMocks(); });

describe('billing_revenue_reports audit regressions', () => {
  it('unwraps canonical ApiResponse envelopes safely', () => {
    expect(extractBillingRevenueReportsArray({ data: { projection: { items: [{ invoiceId: 'I1' }] } } })).toEqual([{ invoiceId: 'I1' }]);
    expect(extractBillingRevenueReportsArray({ data: { items: [{ invoiceId: 'I2' }] } })).toEqual([{ invoiceId: 'I2' }]);
    expect(extractBillingRevenueReportsArray(null)).toEqual([]);
  });

  it('formats currency, masks phones, and preserves zero/false in displayValue', () => {
    expect(FormatCurrency(4500000, 'INR', 'en-IN')).toContain('45,000.00');
    expect(FormatCurrency(100, 'ZZZ', 'en-US')).toBe('—');
    expect(maskSensitivePhone('+91 98765 43210')).toMatch(/\*+3210$/);
    expect(maskSensitivePhone('')).toBe('—');
    expect(displayValue(0)).toBe('0');
    expect(displayValue(false)).toBe('false');
  });

  it('neutralizes CSV formula injection cells', async () => {
    const blobs: Blob[] = [];
    const origC = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const origR = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: (b: Blob) => { blobs.push(b); return 'blob:rev'; } });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: () => undefined });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    try {
      downloadOverdueAgingCsv([{ id: '1', tenant: '=bad', invoiceId: '@inv', daysOverdue: 10, amount: 500, contact: 'Bob', phone: '+9199' }]);
      const text = await readBlob(blobs[0]);
      expect(text).toContain('"\'=bad"');
      expect(text).toContain('"\'@inv"');
      expect(text).toContain('"\'+9199"');
    } finally {
      if (origC) Object.defineProperty(URL, 'createObjectURL', origC);
      else delete (URL as unknown as Record<string, unknown>).createObjectURL;
      if (origR) Object.defineProperty(URL, 'revokeObjectURL', origR);
      else delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
    }
  });

  it('enforces zero role-bucket cross-imports, scoped keys, and Rule 71 late-fee confirm guard', () => {
    const key = SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS.scopedList({ tenantId: 't1', branchId: 'b1', userId: 'u1' }, { agingBucket: '8-30d' });
    expect(key).toEqual(['superadmin', 'billing_revenue_reports', 't1', 'b1', 'u1', 'list', { agingBucket: '8-30d' }]);
    for (const file of ['components/SuperadminBillingOutstandingRevenueReports.tsx', 'hooks/useSuperadminBillingRevenueReportsData.ts', 'loading.tsx']) {
      expect(readMod(file), file).not.toMatch(/@\/app\/frontend_superadmin\/(components|lib|hooks)\//);
    }
    const screenSrc = readMod('components/SuperadminBillingOutstandingRevenueReports.tsx');
    expect(screenSrc).toContain('useSuperadminBillingRevenueReportsConfirm');
    expect(screenSrc).toContain('SuperadminBillingRevenueReportsSectionBoundary');
    expect(screenSrc).toContain('SuperadminBillingRevenueReportsEmptyState');
    expect(screenSrc).toContain('FormatCurrency');
    expect(screenSrc).not.toContain('error.message');
    expect(screenSrc).toContain('scope="col"');
    expect(screenSrc).toContain("tCopy('STATUS_OVERDUE')");

    expect(readMod('api/superadmin_billing_revenue_reports.api.ts')).toContain('Unexpected response envelope');
    expect(readMod('hooks/useSuperadminBillingRevenueReportsData.ts')).toContain("useTranslations('SUPERADMIN_BILLING_REVENUE_REPORTS')");
    expect(readMod('hooks/useSuperadminBillingRevenueReportsConfirm.ts')).toContain("aria-modal");
    expect(readMod('hooks/useSuperadminBillingRevenueReportsConfirm.ts')).toContain('fixed inset-0 z-30');
    expect(readMod('hooks/useSuperadminBillingRevenueReportsConfirm.ts')).toContain('min-h-11');
    expect(readMod('not-found.tsx')).toContain("getTranslations('SUPERADMIN_BILLING_REVENUE_REPORTS')");

    const enKeys = Object.keys(
      (JSON.parse(readMod('locales/superadmin_billing_revenue_reports_en.json')) as { SUPERADMIN_BILLING_REVENUE_REPORTS: Record<string, string> })
        .SUPERADMIN_BILLING_REVENUE_REPORTS,
    ).sort();
    const hiKeys = Object.keys(
      (JSON.parse(readMod('locales/superadmin_billing_revenue_reports_hi.json')) as { SUPERADMIN_BILLING_REVENUE_REPORTS: Record<string, string> })
        .SUPERADMIN_BILLING_REVENUE_REPORTS,
    ).sort();
    expect(enKeys).toEqual(hiKeys);
    expect(screenSrc).toContain('id="revenue-reports-aging-filter"');
    expect(screenSrc).toContain('id="revenue-reports-status-filter"');
    expect(screenSrc).toContain('LOAD_ERROR_403');
    expect(screenSrc).toContain('phone: maskSensitivePhone(phone)');
    expect(readMod('components/SuperadminBillingRevenueReportsPagination.tsx')).toContain('id="revenue-reports-page-size"');
  });
});
