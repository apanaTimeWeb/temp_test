import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const moduleRootCandidates = [
  join(process.cwd(), 'src/app/frontend_manager/manager_finance/finance_security_deposits'),
  join(process.cwd(), 'app/frontend_manager/manager_finance/finance_security_deposits'),
  join(process.cwd(), 'frontend_manager/manager_finance/finance_security_deposits'),
  join(process.cwd(), '..', '..'),
  join(process.cwd(), '..'),
  process.cwd(),
];
const moduleRoot = moduleRootCandidates.find((candidate) =>
  existsSync(join(candidate, 'config/manager_finance_security_deposits.url_config.ts')) &&
  existsSync(join(candidate, 'components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsPage.tsx'))
);
if (!moduleRoot) throw new Error('Could not locate canonical manager_finance module root for finance_security_deposits.');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('Finance sample-fixture ownership and disabled actions — finance_security_deposits', () => {
  it('keeps illustrative records in the module-owned fixture boundary and delegates data to hooks', () => {
    const fixtureSource = readSource('mocks/manager_finance_security_deposits_fixtures/ManagerFinanceSecurityDepositsComponentSampleFixtures.ts');
    expect(fixtureSource).toMatch(/Component-level Finance preview records|static layout fixtures|SAMPLE_/i);
    const pageSource = readSource('components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsPage.tsx');
    const hookSource = readSource('hooks/useManagerFinanceSecurityDepositsData.ts');
    expect(pageSource).toMatch(/useManagerFinanceSecurityDepositsData/);
    expect(pageSource).not.toMatch(/MANAGER_FINANCE_SAMPLE_DEPOSITS|DemoRepository/);
    expect(hookSource).not.toMatch(/MANAGER_FINANCE_SAMPLE_DEPOSITS|DemoRepository|isFrontendDemoModeEnabled/);
    expect(existsSync(join(moduleRoot, 'config/manager_finance_security_deposits.demo_data.ts'))).toBe(false);
    expect(existsSync(join(moduleRoot, 'hooks/ManagerFinanceSecurityDepositsDemoRepository.ts'))).toBe(false);
    expect(pageSource).toMatch(/role="status"/);
    expect(pageSource).not.toMatch(/\{\s*id\s*:\s*['"][A-Z0-9-]+['"]/);
    const moduleImports = [...pageSource.matchAll(/from ['"]([^'"]+)['"]/g)].map((match) => match[1]);
    expect(moduleImports.some((path) => path.includes('/manager_finance/finance_security_deposits/hooks/'))).toBe(true);
    expect(moduleImports.some((path) => path.includes('/api/'))).toBe(false);
    expect(moduleImports.filter((path) => path.includes('/app/frontend_manager/manager_finance/')).every((path) => path.includes('/manager_finance/finance_security_deposits/'))).toBe(true);
  });

  it('routes live backend operations through apiFetch and centralized url_config', () => {
    const apiSource = readSource('api/manager_finance_security_deposits.api.ts');
    expect(apiSource).toContain('MANAGER_FINANCE_SECURITY_DEPOSITS_API');
    expect(apiSource).toMatch(/\bapiFetch\s*</);
    expect(apiSource).not.toMatch(/['"]\/api\//);
    expect(readSource('mocks/manager_finance_security_deposits_fixtures/ManagerFinanceSecurityDepositsComponentSampleFixtures.ts')).toMatch(/Component-level Finance preview records|static layout fixtures/i);
  });

  it('keeps refund workflows owned by their canonical finance route', () => {
    const pageSource = readSource('components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsPage.tsx');
    expect(pageSource).not.toMatch(/RefundRequestPanel|RefundProcessDialog|RefundDeductionDialog/);
    expect(existsSync(join(moduleRoot, 'components/finance_security_deposits_widgets/FinanceSecurityDepositsRefundRequestPanel.tsx'))).toBe(false);
    expect(existsSync(join(moduleRoot, '..', 'finance_security_deposits/config/manager_finance_security_deposits.url_config.ts'))).toBe(true);
  });
});
