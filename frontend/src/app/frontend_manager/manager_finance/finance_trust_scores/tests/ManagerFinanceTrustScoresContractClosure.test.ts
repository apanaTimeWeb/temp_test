import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const moduleRootCandidates = [
  join(process.cwd(), 'src/app/frontend_manager/manager_finance/finance_trust_scores'),
  join(process.cwd(), 'app/frontend_manager/manager_finance/finance_trust_scores'),
  join(process.cwd(), 'frontend_manager/manager_finance/finance_trust_scores'),
  join(process.cwd(), '..', '..'),
  join(process.cwd(), '..'),
  process.cwd(),
];
const moduleRoot = moduleRootCandidates.find((candidate) =>
  existsSync(join(candidate, 'config/manager_finance_trust_scores.url_config.ts')) &&
  existsSync(join(candidate, 'components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTrustScorePage.tsx'))
);
if (!moduleRoot) throw new Error('Could not locate canonical manager_finance module root for finance_trust_scores.');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('Finance live contract closure — finance_trust_scores', () => {
  it('routes live backend operations through apiFetch and centralized url_config', () => {
    const api = readSource('api/manager_finance_trust_scores.api.ts');
    expect(api).toContain('MANAGER_FINANCE_TRUST_SCORES_API');
    expect(api).toMatch(/\bapiFetch\s*</);
    expect(api).not.toMatch(/['"]\/api\//);
  });

  it('exposes visible status live region without hidden fake sample warnings or disabled placeholders', () => {
    const pageSource = readSource('components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTrustScorePage.tsx');
    expect(pageSource).toMatch(/role="status"/);
    expect(pageSource).not.toContain('manager-finance-trust-score-sample-warning');
    expect(pageSource).not.toMatch(/className="hidden"[^>]*role="status"/);
    expect(pageSource).not.toMatch(/onClick=\{\s*async\s*\(\)\s*=>\s*(?:apiFetch|fetch)\(/);
  });

  it('does not mount refund or fine-receipt workflows outside their canonical modules', () => {
    const pageSource = readSource('components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTrustScorePage.tsx');
    expect(pageSource).not.toMatch(/RefundRequestPanel|RefundProcessDialog|RefundDeductionDialog|FineReceiptPanel/);
    expect(existsSync(join(moduleRoot, '..', 'finance_fines_payments/config/manager_finance_fines_payments.url_config.ts'))).toBe(true);
  });
});
