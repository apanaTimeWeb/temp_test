import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS', () => {
  it('scopes list keys by libraryId and filters', () => {
    const k1 = MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list('lib-1', { status: 'FAILED' });
    const k2 = MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list('lib-2', { status: 'FAILED' });
    const k3 = MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.all).toEqual(['manager', 'communication', 'whatsapp_logs']);
  });
});
