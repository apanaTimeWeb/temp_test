import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS', () => {
  it('scopes list and preview keys by tenantId, branchId, and userId', () => {
    const k1 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-a', userId: 'u-1' },
      { category: 'billing' },
    );
    const k2 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list(
      { tenantId: 'lib-1', branchId: 'br-b', userId: 'u-1' },
      { category: 'billing' },
    );
    const p1 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.preview('lib-1', 'tpl-1');
    const k3 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1).toEqual([
      'manager',
      'communication',
      'whatsapp_templates',
      'lib-1',
      'br-a',
      'u-1',
      'list',
      { category: 'billing' },
    ]);
    expect(k3).toEqual([
      'manager',
      'communication',
      'whatsapp_templates',
      'default',
      'default',
      'default',
      'list',
      {},
    ]);
    expect(p1).toEqual([
      'manager',
      'communication',
      'whatsapp_templates',
      'lib-1',
      'default',
      'default',
      'preview',
      'tpl-1',
    ]);
  });
});
