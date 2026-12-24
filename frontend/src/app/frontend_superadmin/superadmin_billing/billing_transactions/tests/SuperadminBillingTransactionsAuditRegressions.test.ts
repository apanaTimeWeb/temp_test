/* @vitest-environment jsdom */
// RESPONSIBILITY: Regression tests for billing_transactions audit repairs (isolation, CSV formula neutralization, FormatCurrency, query keys, DTO filters).
import { describe, expect, it, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.query_keys';
import { extractBillingTransactionsArray } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsEnvelope';
import { displayValue, FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsFormatters';
import { downloadSuperadminTransactionsCsv } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsExportUtils';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_billing/billing_transactions');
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

describe('billing_transactions audit regressions', () => {
  it('unwraps canonical ApiResponse envelopes safely', () => {
    expect(extractBillingTransactionsArray({ data: { projection: { items: [{ id: 'T1' }] } } })).toEqual([{ id: 'T1' }]);
    expect(extractBillingTransactionsArray({ data: { items: [{ id: 'T2' }] } })).toEqual([{ id: 'T2' }]);
    expect(extractBillingTransactionsArray(null)).toEqual([]);
  });

  it('formats currency subunits and preserves zero/false in displayValue', () => {
    expect(FormatCurrency(1770000, 'INR', 'en-IN')).toContain('17,700.00');
    expect(FormatCurrency(100, 'JPY', 'en-US')).not.toBe('—');
    expect(FormatCurrency(100, 'ZZZ', 'en-US')).toBe('—');
    expect(displayValue(null)).toBe('—');
    expect(displayValue('')).toBe('—');
    expect(displayValue(0)).toBe('0');
    expect(displayValue(false)).toBe('false');
  });

  it('neutralizes CSV formula injection cells', async () => {
    const blobs: Blob[] = [];
    const origC = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const origR = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: (b: Blob) => { blobs.push(b); return 'blob:txn'; } });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: () => undefined });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    try {
      downloadSuperadminTransactionsCsv([{
        id: '=cmd|calc', invoiceId: 'INV-1', tenant: '@bad', date: '19 Dec', amount: 100, fee: 0, netAmount: 100,
        method: 'UPI', gateway: 'Razorpay', utr: '+999', status: 'Success',
      }]);
      const text = await readBlob(blobs[0]);
      expect(text).toContain('"\'=cmd|calc"');
      expect(text).toContain('"\'@bad"');
      expect(text).toContain('"\'+999"');
    } finally {
      if (origC) Object.defineProperty(URL, 'createObjectURL', origC);
      else delete (URL as unknown as Record<string, unknown>).createObjectURL;
      if (origR) Object.defineProperty(URL, 'revokeObjectURL', origR);
      else delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
    }
  });

  it('isolates query keys by session scope and keeps zero role-bucket cross-imports', () => {
    const key = SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS.scopedList({ tenantId: 't1', branchId: 'b1', userId: 'u1' }, { status: 'Failed' });
    expect(key).toEqual(['superadmin', 'billing_transactions', 't1', 'b1', 'u1', 'list', { status: 'Failed' }]);
    for (const file of ['components/SuperadminBillingTransactionsLedger.tsx', 'hooks/useSuperadminBillingTransactionsData.ts', 'loading.tsx']) {
      expect(readMod(file), file).not.toMatch(/@\/app\/frontend_superadmin\/(components|lib|hooks)\//);
    }
    const ledgerSrc = readMod('components/SuperadminBillingTransactionsLedger.tsx');
    expect(ledgerSrc).toContain('SuperadminBillingTransactionsSectionBoundary');
    expect(ledgerSrc).toContain('SuperadminBillingTransactionsEmptyState');
    expect(ledgerSrc).toContain('FormatCurrency');
    expect(ledgerSrc).not.toContain('error.message');
    expect(ledgerSrc).toContain('scope="col"');
    expect(ledgerSrc).toContain("tCopy('STATUS_FAILED')");
    expect(ledgerSrc).toContain("tCopy('LOAD_ERROR_403')");
    expect(ledgerSrc).toContain('BillingTransactionsRequestError');
    expect(ledgerSrc).toContain('safePage');
    expect(ledgerSrc).toContain('bg-purple-bg text-purple-text');
    expect(ledgerSrc).toContain('id="billing-transactions-search"');
    expect(ledgerSrc).toContain('id="billing-transactions-method"');
    expect(ledgerSrc).toContain('id="billing-transactions-gateway"');
    expect(ledgerSrc).toContain('id="billing-transactions-status"');
    expect(ledgerSrc).toContain('displayValue(txn.utr)');
    expect(ledgerSrc).not.toContain("gatewayFilter as BillingTransactionsFilterParams['gateway']");
    expect(readMod('components/SuperadminBillingTransactionsPagination.tsx')).toContain('id="billing-transactions-page-size"');
    expect(readMod('components/SuperadminBillingTransactionsPagination.tsx')).toContain('min-h-11');

    expect(readMod('api/superadmin_billing_transactions.api.ts')).toContain('Unexpected response envelope');
    expect(readMod('api/superadmin_billing_transactions.api.ts')).toContain('BillingTransactionsRequestError');
    expect(readMod('hooks/useSuperadminBillingTransactionsData.ts')).toContain("useTranslations('SUPERADMIN_BILLING_TRANSACTIONS')");
    expect(readMod('hooks/useSuperadminBillingTransactionsData.ts')).toContain('BillingTransactionsRequestError');
    expect(readMod('not-found.tsx')).toContain("getTranslations('SUPERADMIN_BILLING_TRANSACTIONS')");
    expect(readMod('not-found.tsx')).toContain('min-h-11');

    const enKeys = Object.keys(
      (JSON.parse(readMod('locales/superadmin_billing_transactions_en.json')) as { SUPERADMIN_BILLING_TRANSACTIONS: Record<string, string> })
        .SUPERADMIN_BILLING_TRANSACTIONS,
    ).sort();
    const hiKeys = Object.keys(
      (JSON.parse(readMod('locales/superadmin_billing_transactions_hi.json')) as { SUPERADMIN_BILLING_TRANSACTIONS: Record<string, string> })
        .SUPERADMIN_BILLING_TRANSACTIONS,
    ).sort();
    expect(enKeys).toEqual(hiKeys);
  });
});
