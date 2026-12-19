import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/config/manager_communication_whatsapp_logs.url_config';
import { managerWhatsappLogsHandlers } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/mocks/manager_communication_whatsapp_logs_handlers/ManagerCommunicationWhatsappLogsHandlers';
import {
  escapeWhatsappLogsCsvCell,
  resolveWhatsappLogsErrorKey,
  WhatsappLogsRequestError,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/utils/ManagerCommunicationWhatsappLogsUtilities';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer(...managerWhatsappLogsHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('whatsapp logs MSW handlers & security helpers', () => {
  it('neutralizes CSV formula injection payloads', () => {
    expect(escapeWhatsappLogsCsvCell('=cmd|"/C calc"!A0')).toBe(`"'=cmd|""/C calc""!A0"`);
    expect(escapeWhatsappLogsCsvCell('+919876543210')).toBe(`"'+919876543210"`);
  });

  it('maps HTTP statuses to safe localized error keys', () => {
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(401, 'ERR'))).toBe('UNAUTHORIZED');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(403, 'ERR'))).toBe('FORBIDDEN');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(404, 'ERR'))).toBe('NOT_FOUND');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(409, 'ERR'))).toBe('CONFLICT');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(429, 'ERR'))).toBe('RATE_LIMITED');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(500, 'ERR'))).toBe('SERVER_ERROR');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(502, 'INVALID_RESPONSE_SCHEMA'))).toBe('INVALID_RESPONSE_SCHEMA');
  });

  it('serves populated, empty, 500, 401, 504, export-csv, and resend routes', async () => {
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}`)).status).toBe(200);
    expect((await (await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}?__testMode=empty`)).json()).data).toEqual([]);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}?__testMode=error`)).status).toBe(500);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}?__testMode=unauthorized`)).status).toBe(401);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}?__testMode=timeout`)).status).toBe(504);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.EXPORT_CSV}`)).status).toBe(200);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.RESEND('wa-2')}`, { method: 'POST' })).status).toBe(201);
  });
});
