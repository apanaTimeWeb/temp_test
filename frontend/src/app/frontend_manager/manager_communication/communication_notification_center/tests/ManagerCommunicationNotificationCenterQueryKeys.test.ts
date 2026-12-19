import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS', () => {
  it('scopes list, members, and quickTemplates keys by tenantId, branchId, and userId', () => {
    const k1 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-a', userId: 'u-1' },
      { category: 'admissions' },
    );
    const k2 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-b', userId: 'u-1' },
      { category: 'admissions' },
    );
    const m1 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.members('lib-1');
    const t1 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.quickTemplates('lib-1');
    const k3 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1).toEqual([
      'manager',
      'communication',
      'notification_center',
      'lib-1',
      'br-a',
      'u-1',
      'list',
      { category: 'admissions' },
    ]);
    expect(k3).toEqual([
      'manager',
      'communication',
      'notification_center',
      'default',
      'default',
      'default',
      'list',
      {},
    ]);
    expect(m1).toEqual(['manager', 'communication', 'notification_center', 'lib-1', 'default', 'default', 'members']);
    expect(t1).toEqual(['manager', 'communication', 'notification_center', 'lib-1', 'default', 'default', 'quick_templates']);
  });
});
