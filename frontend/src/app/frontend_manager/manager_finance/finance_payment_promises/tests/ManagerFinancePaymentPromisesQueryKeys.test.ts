import { MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS', () => {
  it('scopes list keys by libraryId and filters', () => {
    const k1 = MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.list('lib-1', { status: 'pending' });
    const k2 = MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.list('lib-2', { status: 'pending' });
    const k3 = MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all).toEqual(['manager', 'finance', 'payment_promises']);
  });
});
