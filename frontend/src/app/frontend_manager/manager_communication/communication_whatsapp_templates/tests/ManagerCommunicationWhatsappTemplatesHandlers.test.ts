import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/config/manager_communication_whatsapp_templates.url_config';
import { managerWhatsappTemplatesHandlers } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/mocks/manager_communication_whatsapp_templates_handlers/ManagerCommunicationWhatsappTemplatesHandlers';
import {
  maskTemplatePhone,
  resolveWhatsappTemplatesErrorKey,
  resolveWhatsappTemplatesErrorMessage,
  WhatsappTemplatesRequestError,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesErrorHelpers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer(...managerWhatsappTemplatesHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('whatsapp templates MSW handlers & helpers', () => {
  it('masks phone numbers and maps HTTP statuses safely', () => {
    expect(maskTemplatePhone('9876543210')).toBe('••••••3210');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(401, 'ERR'))).toBe('UNAUTHORIZED');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(403, 'ERR'))).toBe('FORBIDDEN');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(404, 'ERR'))).toBe('NOT_FOUND');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(409, 'ERR'))).toBe('CONFLICT');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(429, 'ERR'))).toBe('RATE_LIMITED');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(500, 'ERR'))).toBe('SERVER_ERROR');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(502, 'INVALID_RESPONSE_SCHEMA'))).toBe('INVALID_RESPONSE_SCHEMA');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(400, 'MANAGER.WA_TPL.FORBIDDEN'))).toBe('FORBIDDEN');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(400, 'MANAGER.WA_TPL.NOT_FOUND'))).toBe('NOT_FOUND');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(400, 'MANAGER.WA_TPL.CONFLICT'))).toBe('CONFLICT');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(400, 'IDEMPOTENCY.KEY_CONFLICT'))).toBe('CONFLICT');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(400, 'IDEMPOTENCY.REQUEST_IN_PROGRESS'))).toBe('CONFLICT');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(400, 'MANAGER.WA_TPL.DATABASE_UNAVAILABLE'))).toBe('SERVER_ERROR');
    expect(resolveWhatsappTemplatesErrorKey(new WhatsappTemplatesRequestError(400, 'MANAGER.WA_TPL.TRANSACTION_FAILED'))).toBe('SERVER_ERROR');
    const tErrors = (k: string) => `ERR:${k}`;
    expect(
      resolveWhatsappTemplatesErrorMessage(
        new WhatsappTemplatesRequestError(409, 'MANAGER.WA_TPL.CONFLICT', 'Template was modified by another user; refresh and try again'),
        tErrors,
        'SAVE_FAILED',
      ),
    ).toBe('Template was modified by another user; refresh and try again');
    expect(
      resolveWhatsappTemplatesErrorMessage(
        new WhatsappTemplatesRequestError(500, 'MANAGER.WA_TPL.TRANSACTION_FAILED', 'SELECT * FROM admin_whatsapp_templates'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('ERR:SERVER_ERROR');
  });

  it('handles populated, empty, 500, 401, 504, preview, PATCH, and test POST routes', async () => {
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}`)).status).toBe(200);
    expect((await (await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?__testMode=empty`)).json()).data).toEqual([]);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?__testMode=error`)).status).toBe(500);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?__testMode=unauthorized`)).status).toBe(401);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?__testMode=timeout`)).status).toBe(504);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.PREVIEW('tpl-1')}`)).status).toBe(200);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.UPDATE('tpl-1')}`, { method: 'PATCH' })).status).toBe(200);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.TEST('tpl-1')}`, { method: 'POST' })).status).toBe(201);
  });
});
