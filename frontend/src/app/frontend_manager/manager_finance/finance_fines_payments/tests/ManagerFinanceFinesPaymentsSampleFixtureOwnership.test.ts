import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const moduleRootCandidates = [
  join(process.cwd(), 'src/app/frontend_manager/manager_finance/finance_fines_payments'),
  join(process.cwd(), 'app/frontend_manager/manager_finance/finance_fines_payments'),
  join(process.cwd(), 'frontend_manager/manager_finance/finance_fines_payments'),
  join(process.cwd(), '..', '..'),
  join(process.cwd(), '..'),
  process.cwd(),
];
const moduleRoot = moduleRootCandidates.find((candidate) =>
  existsSync(join(candidate, 'config/manager_finance_fines_payments.url_config.ts')) &&
  existsSync(join(candidate, 'components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx'))
);
if (!moduleRoot) throw new Error('Could not locate the canonical manager_finance module for finance_fines_payments.');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('Finance sample-fixture ownership and disabled actions — finance_fines_payments', () => {
  it('keeps production page and hooks free of sample fixtures and demo repositories', () => {
    const fixtureSource = readSource('mocks/manager_finance_fines_payments_fixtures/ManagerFinanceFinesPaymentsComponentSampleFixtures.ts');
    expect(fixtureSource).toMatch(/Component-level Finance preview records|static layout fixtures|SAMPLE_/i);
    const pageSource = readSource('components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx');
    const hookSource = readSource('hooks/useManagerFinanceFinesPaymentsPageData.ts');
    expect(pageSource).not.toMatch(/MANAGER_FINANCE_SAMPLE_|SAMPLE_FIXTURES|DemoRepository/);
    expect(hookSource).not.toMatch(/MANAGER_FINANCE_SAMPLE_|SAMPLE_FIXTURES|DemoRepository|isFrontendDemoModeEnabled/);
    expect(pageSource).toMatch(/role="status"|data-testid=/);
    expect(pageSource).not.toMatch(/\{\s*id\s*:\s*['"][A-Z0-9-]+['"]/);
    const moduleImports = [...pageSource.matchAll(/from ['"]([^'"]+)['"]/g)].map((match) => match[1]);
    expect(moduleImports.some((path) => path.includes('/mocks/'))).toBe(false);
    expect(moduleImports.filter((path) => path.includes('/app/frontend_manager/manager_finance/')).every((path) => path.includes('/manager_finance/finance_fines_payments/'))).toBe(true);
    expect(existsSync(join(moduleRoot, 'config/manager_finance_fines_payments.demo_data.ts'))).toBe(false);
    expect(existsSync(join(moduleRoot, 'hooks/ManagerFinanceFinesPaymentsDemoRepository.ts'))).toBe(false);
  });

  it('routes live backend operations through apiFetch and centralized url_config', () => {
    const apiSource = readSource('api/manager_finance_fines_payments.api.ts');
    expect(apiSource).toContain('MANAGER_FINANCE_FINES_PAYMENTS_API');
    expect(apiSource).toMatch(/\bapiFetch\s*</);
    expect(apiSource).not.toMatch(/['"]\/api\//);
    expect(readSource('mocks/manager_finance_fines_payments_fixtures/ManagerFinanceFinesPaymentsComponentSampleFixtures.ts')).toMatch(/Component-level Finance preview records|static layout fixtures/i);
  });

  it('keeps refund management owned canonically by security deposits without duplicate UI in fines payments', () => {
    const pageSource = readSource('components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx');
    const routeSource = readSource('config/manager_finance_fines_payments.url_config.ts');
    expect(pageSource).not.toContain('refundRequests');
    expect(pageSource).not.toContain('ManagerFinanceFinesPaymentsRefundRequestPanel');
    expect(routeSource).toContain("REFUNDS: '/frontend_manager/manager_finance/finance_security_deposits'");
    expect(existsSync(join(moduleRoot, 'components/manager_finance_fines_payments_widgets/ManagerFinanceFinesPaymentsRefundRequestPanel.tsx'))).toBe(false);
    expect(existsSync(join(moduleRoot, '..', 'finance_security_deposits/config/manager_finance_security_deposits.url_config.ts'))).toBe(true);
  });
});
