import { MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS', () => {
  it('scopes list and detail keys by libraryId', () => {
    const k1 = MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS.list('lib-1', { badge: 'Gold' });
    const k2 = MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS.list('lib-2', { badge: 'Gold' });
    const k3 = MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS.list(undefined);
    const d1 = MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS.detail('lib-1', 'LIB-1030');

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(d1).toEqual(['manager', 'finance', 'trust_scores', 'detail', 'lib-1', 'LIB-1030']);
  });
});
