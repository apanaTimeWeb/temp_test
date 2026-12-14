import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS', () => {
  it('scopes list and members keys by libraryId', () => {
    const k1 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list('lib-1', { category: 'admissions' });
    const k2 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list('lib-2', { category: 'admissions' });
    const m1 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.members('lib-1');
    const k3 = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(m1).toEqual(['manager', 'communication', 'notification_center', 'members', 'lib-1']);
  });
});
