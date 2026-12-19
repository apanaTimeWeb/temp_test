import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const moduleRootCandidates = [
  join(process.cwd(), 'src/app/frontend_manager/manager_finance/finance_payment_promises'),
  join(process.cwd(), 'app/frontend_manager/manager_finance/finance_payment_promises'),
  join(process.cwd(), 'frontend_manager/manager_finance/finance_payment_promises'),
  join(process.cwd(), '..', '..'),
  join(process.cwd(), '..'),
  process.cwd(),
];
const moduleRoot = moduleRootCandidates.find((candidate) =>
  existsSync(join(candidate, 'config/manager_finance_payment_promises.url_config.ts')) &&
  existsSync(join(candidate, 'components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesPage.tsx'))
);
if (!moduleRoot) throw new Error('Could not locate canonical manager_finance module root for finance_payment_promises.');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('Finance contract-dependent interaction closure — finance_payment_promises', () => {
  it('routes live backend operations through apiFetch and centralized url_config', () => {
    const api = readSource('api/manager_finance_payment_promises.api.ts');
    expect(api).toContain('MANAGER_FINANCE_PAYMENT_PROMISES_API');
    expect(api).toMatch(/\bapiFetch\s*</);
    expect(api).not.toMatch(/['"]\/api\//);
  });

  it('keeps the canonical page wired to live hooks with truthful status semantics and no raw fetch calls', () => {
    const pageSource = readSource('components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesPage.tsx');
    expect(pageSource).toMatch(/useManagerFinancePaymentPromisesData/);
    expect(pageSource).toMatch(/role="status"/);
    expect(pageSource).not.toMatch(/Direct Sync Unavailable/i);
    expect(pageSource).not.toMatch(/onClick=\{\s*async\s*\(\)\s*=>\s*(?:apiFetch|fetch)\(/);
  });

  it('does not mount refund or fine-receipt workflows outside their canonical modules', () => {
    const pageSource = readSource('components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesPage.tsx');
    expect(pageSource).not.toMatch(/RefundRequestPanel|RefundProcessDialog|RefundDeductionDialog|FineReceiptPanel/);
    expect(existsSync(join(moduleRoot, '..', 'finance_fines_payments/config/manager_finance_fines_payments.url_config.ts'))).toBe(true);
  });
});
