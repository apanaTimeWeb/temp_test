import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS', () => {
  it('scopes list keys by tenantId, branchId, userId, and filters', () => {
    const k1 = MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-a', userId: 'u-1' },
      { status: 'FAILED' },
    );
    const k2 = MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-b', userId: 'u-1' },
      { status: 'FAILED' },
    );
    const k3 = MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1).toEqual([
      'manager',
      'communication',
      'whatsapp_logs',
      'lib-1',
      'br-a',
      'u-1',
      'list',
      { status: 'FAILED' },
    ]);
    expect(k3).toEqual([
      'manager',
      'communication',
      'whatsapp_logs',
      'default',
      'default',
      'default',
      'list',
      {},
    ]);
    expect(MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.all()).toEqual([
      'manager',
      'communication',
      'whatsapp_logs',
      'default',
      'default',
      'default',
    ]);
  });
});
