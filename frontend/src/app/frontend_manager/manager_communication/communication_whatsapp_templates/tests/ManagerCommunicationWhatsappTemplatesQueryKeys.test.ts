import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS', () => {
  it('scopes list and preview keys by libraryId', () => {
    const k1 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list('lib-1', { category: 'billing' });
    const k2 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list('lib-2', { category: 'billing' });
    const p1 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.preview('lib-1', 'tpl-1');
    const k3 = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(p1).toEqual(['manager', 'communication', 'whatsapp_templates', 'preview', 'lib-1', 'tpl-1']);
  });
});
