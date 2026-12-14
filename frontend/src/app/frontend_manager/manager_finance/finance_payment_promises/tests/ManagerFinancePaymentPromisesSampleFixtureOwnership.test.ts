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

describe('Finance sample-fixture ownership and disabled actions — finance_payment_promises', () => {
  it('keeps illustrative records in the module-owned fixture boundary and delegates data to hooks', () => {
    const fixtureSource = readSource('mocks/manager_finance_payment_promises_fixtures/ManagerFinancePaymentPromisesComponentSampleFixtures.ts');
    expect(fixtureSource).toMatch(/Component-level Finance preview records|static layout fixtures|SAMPLE_/i);
    const pageSource = readSource('components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesPage.tsx');
    const hookSource = readSource('hooks/useManagerFinancePaymentPromisesData.ts');
    expect(pageSource).toMatch(/useManagerFinancePaymentPromisesData/);
    expect(pageSource).not.toMatch(/MANAGER_FINANCE_PAYMENT_PROMISE_SAMPLE_|DemoRepository/);
    expect(hookSource).not.toMatch(/MANAGER_FINANCE_PAYMENT_PROMISE_SAMPLE_|DemoRepository|isFrontendDemoModeEnabled/);
    expect(existsSync(join(moduleRoot, 'config/manager_finance_payment_promises.demo_data.ts'))).toBe(false);
    expect(existsSync(join(moduleRoot, 'hooks/ManagerFinancePaymentPromisesDemoRepository.ts'))).toBe(false);
    expect(pageSource).toMatch(/role="status"/);
    expect(pageSource).not.toMatch(/\{\s*id\s*:\s*['"][A-Z0-9-]+['"]/);
    const moduleImports = [...pageSource.matchAll(/from ['"]([^'"]+)['"]/g)].map((match) => match[1]);
    expect(moduleImports.some((path) => path.includes('/manager_finance/finance_payment_promises/hooks/'))).toBe(true);
    expect(moduleImports.some((path) => path.includes('/api/'))).toBe(false);
    expect(moduleImports.filter((path) => path.includes('/app/frontend_manager/manager_finance/')).every((path) => path.includes('/manager_finance/finance_payment_promises/'))).toBe(true);
  });

  it('routes live backend operations through apiFetch and centralized url_config', () => {
    const apiSource = readSource('api/manager_finance_payment_promises.api.ts');
    expect(apiSource).toContain('MANAGER_FINANCE_PAYMENT_PROMISES_API');
    expect(apiSource).toMatch(/\bapiFetch\s*</);
    expect(apiSource).not.toMatch(/['"]\/api\//);
    expect(readSource('mocks/manager_finance_payment_promises_fixtures/ManagerFinancePaymentPromisesComponentSampleFixtures.ts')).toMatch(/Component-level Finance preview records|static layout fixtures/i);
  });

  it('keeps refund workflows owned by their canonical finance route', () => {
    const pageSource = readSource('components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesPage.tsx');
    expect(pageSource).not.toMatch(/RefundRequestPanel|RefundProcessDialog|RefundDeductionDialog/);
    expect(existsSync(join(moduleRoot, 'components/finance_payment_promises_widgets/FinancePaymentPromisesRefundRequestPanel.tsx'))).toBe(false);
    expect(existsSync(join(moduleRoot, '..', 'finance_security_deposits/config/manager_finance_security_deposits.url_config.ts'))).toBe(true);
  });
});
