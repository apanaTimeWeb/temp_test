import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const moduleRootCandidates = [
  join(process.cwd(), 'src/app/frontend_manager/manager_finance/finance_renewals'),
  join(process.cwd(), 'app/frontend_manager/manager_finance/finance_renewals'),
  join(process.cwd(), 'frontend_manager/manager_finance/finance_renewals'),
  join(process.cwd(), '..', '..'),
  join(process.cwd(), '..'),
  process.cwd(),
];
const moduleRoot = moduleRootCandidates.find((candidate) =>
  existsSync(join(candidate, 'config/manager_finance_renewals.url_config.ts')) &&
  existsSync(join(candidate, 'components/manager_finance_renewals_views/ManagerFinanceRenewalsPage.tsx'))
);
if (!moduleRoot) throw new Error('Could not locate canonical manager_finance module root for finance_renewals.');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('Finance contract-dependent interaction closure — finance_renewals', () => {
  it('routes live backend operations through apiFetch and centralized url_config', () => {
    const api = readSource('api/manager_finance_renewals.api.ts');
    expect(api).toContain('MANAGER_FINANCE_RENEWALS_API');
    expect(api).toMatch(/\bapiFetch\s*</);
    expect(api).not.toMatch(/['"]\/api\//);
  });

  it('routes live renewals through hooks without inline API calls or dead unavailable buttons', () => {
    const pageSource = readSource('components/manager_finance_renewals_views/ManagerFinanceRenewalsPage.tsx');
    expect(pageSource).toMatch(/role="status"/);
    expect(pageSource).toMatch(/useManagerFinanceRenewalsData/);
    expect(pageSource).not.toContain('Renewal API Unavailable');
    expect(pageSource).not.toMatch(/onClick=\{\s*async\s*\(\)\s*=>\s*(?:apiFetch|fetch)\(/);
  });

  it('does not mount refund or fine-receipt workflows outside their canonical modules', () => {
    const pageSource = readSource('components/manager_finance_renewals_views/ManagerFinanceRenewalsPage.tsx');
    expect(pageSource).not.toMatch(/RefundRequestPanel|RefundProcessDialog|RefundDeductionDialog|FineReceiptPanel/);
    expect(existsSync(join(moduleRoot, '..', 'finance_fines_payments/config/manager_finance_fines_payments.url_config.ts'))).toBe(true);
  });
});
