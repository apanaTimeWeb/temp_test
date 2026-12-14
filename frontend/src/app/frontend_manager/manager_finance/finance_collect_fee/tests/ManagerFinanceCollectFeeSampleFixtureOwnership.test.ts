import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const moduleRootCandidates = [
  join(process.cwd(), 'src/app/frontend_manager/manager_finance/finance_collect_fee'),
  join(process.cwd(), 'app/frontend_manager/manager_finance/finance_collect_fee'),
  join(process.cwd(), 'frontend_manager/manager_finance/finance_collect_fee'),
  join(process.cwd(), '..', '..'),
  join(process.cwd(), '..'),
  process.cwd(),
];
const moduleRoot = moduleRootCandidates.find((candidate) =>
  existsSync(join(candidate, 'config/manager_finance_collect_fee.url_config.ts')) &&
  existsSync(join(candidate, 'components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePage.tsx'))
);
if (!moduleRoot) throw new Error('Could not locate the canonical manager_finance module for finance_collect_fee.');
const frontendManagerRoot = join(moduleRoot, '..', '..');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('Finance sample-fixture ownership and disabled actions — finance_collect_fee', () => {
  it('keeps illustrative records inside this module and delegates data ownership to hooks', () => {
    const fixtureSource = readSource('mocks/manager_finance_collect_fee_fixtures/ManagerFinanceCollectFeeComponentSampleFixtures.ts');
    expect(fixtureSource).toMatch(/Component-level Finance preview records|static layout fixtures|SAMPLE_/i);
    const pageSource = readSource('components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePage.tsx');
    expect(pageSource).toMatch(/useManagerFinanceCollectFeeData/);
    expect(pageSource).not.toMatch(/\{\s*id\s*:\s*['"][A-Z0-9-]+['"]/);
    const moduleImports = [...pageSource.matchAll(/from ['"]([^'"]+)['"]/g)].map((match) => match[1]);
    expect(moduleImports.some((path) => path.includes('/manager_finance/finance_collect_fee/hooks/'))).toBe(true);
    expect(moduleImports.some((path) => path.includes('/api/'))).toBe(false);
    expect(moduleImports.filter((path) => path.includes('/app/frontend_manager/manager_finance/')).every((path) => path.includes('/manager_finance/finance_collect_fee/'))).toBe(true);
  });

  it('routes live backend operations through apiFetch and centralized url_config', () => {
    const apiSource = readSource('api/manager_finance_collect_fee.api.ts');
    expect(apiSource).toContain('MANAGER_FINANCE_COLLECT_FEE_API');
    expect(apiSource).toMatch(/\bapiFetch\s*</);
    expect(apiSource).not.toMatch(/['"]\/api\//);
    expect(readSource('mocks/manager_finance_collect_fee_fixtures/ManagerFinanceCollectFeeComponentSampleFixtures.ts')).toMatch(/Component-level Finance preview records|static layout fixtures/i);
  });

  it('keeps refund processing owned by the dedicated finance_refunds route', () => {
    const collectPage = readSource('components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePage.tsx');
    const routeConfig = readSource('config/manager_finance_collect_fee.url_config.ts');
    expect(collectPage).not.toContain('ManagerFinanceCollectFeeRefundRequestPanel');
    expect(collectPage).not.toContain('ManagerFinanceCollectFeeRefundProcessDialog');
    expect(routeConfig).toContain('MANAGER_FINANCE_COLLECT_FEE_ROUTES');
    expect(existsSync(join(frontendManagerRoot, 'manager_finance/finance_security_deposits/config/manager_finance_security_deposits.url_config.ts'))).toBe(true);
  });
});
