import { MANAGER_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_COMMUNICATION_QUERY_KEYS', () => {
  it('scopes list and members keys by tenantId, branchId, and userId', () => {
    const k1 = MANAGER_COMMUNICATION_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-a', userId: 'u-1' },
      { status: 'OPEN' },
    );
    const k2 = MANAGER_COMMUNICATION_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-b', userId: 'u-1' },
      { status: 'OPEN' },
    );
    const k3 = MANAGER_COMMUNICATION_QUERY_KEYS.list(undefined);
    const m1 = MANAGER_COMMUNICATION_QUERY_KEYS.members('lib-1');

    expect(k1).not.toEqual(k2);
    expect(k1).toEqual([
      'manager',
      'communication',
      'complaints',
      'lib-1',
      'br-a',
      'u-1',
      'list',
      { status: 'OPEN' },
    ]);
    expect(k3).toEqual([
      'manager',
      'communication',
      'complaints',
      'default',
      'default',
      'default',
      'list',
      {},
    ]);
    expect(m1).toEqual([
      'manager',
      'communication',
      'complaints',
      'lib-1',
      'default',
      'default',
      'members',
    ]);
  });
});
