import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS', () => {
  it('scopes list and kpis keys by libraryId and settlementDate', () => {
    const k1 = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.list('lib-1', '2026-04-12');
    const k2 = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.list('lib-2', '2026-04-12');
    const k3 = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.list(undefined, '2026-04-12');
    const kp1 = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.kpis('lib-1', '2026-04-12');

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(kp1).toEqual(['manager', 'accounts_assets', 'daily_settlement', 'kpis', 'lib-1', '2026-04-12']);
  });

  it('isolates scopedList and scopedKpis across tenantId, branchId, and userId', () => {
    const a = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedList(
      { tenantId: 't-1', branchId: 'b-1', userId: 'u-1' },
      '2026-12-19',
    );
    const diffTenant = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedList(
      { tenantId: 't-2', branchId: 'b-1', userId: 'u-1' },
      '2026-12-19',
    );
    const diffBranch = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedList(
      { tenantId: 't-1', branchId: 'b-2', userId: 'u-1' },
      '2026-12-19',
    );
    const diffUser = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedList(
      { tenantId: 't-1', branchId: 'b-1', userId: 'u-2' },
      '2026-12-19',
    );
    expect(a).not.toEqual(diffTenant);
    expect(a).not.toEqual(diffBranch);
    expect(a).not.toEqual(diffUser);
  });
});
