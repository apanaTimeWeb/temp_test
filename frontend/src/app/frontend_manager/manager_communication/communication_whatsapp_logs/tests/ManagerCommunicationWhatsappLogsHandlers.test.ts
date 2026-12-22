import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/config/manager_communication_whatsapp_logs.url_config';
import { managerWhatsappLogsHandlers } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/mocks/manager_communication_whatsapp_logs_handlers/ManagerCommunicationWhatsappLogsHandlers';
import {
  escapeWhatsappLogsCsvCell,
  formatWhatsappLogsLocalIsoDate,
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
  it('neutralizes CSV formula injection payloads including leading whitespace and formats local ISO dates', () => {
    expect(escapeWhatsappLogsCsvCell('=cmd|"/C calc"!A0')).toBe(`"'=cmd|""/C calc""!A0"`);
    expect(escapeWhatsappLogsCsvCell('+919876543210')).toBe(`"'+919876543210"`);
    expect(escapeWhatsappLogsCsvCell('  =SUM(A1:A2)')).toBe(`"'  =SUM(A1:A2)"`);
    expect(escapeWhatsappLogsCsvCell('\t@cmd')).toBe(`"'\t@cmd"`);
    expect(formatWhatsappLogsLocalIsoDate(new Date(2026, 11, 21))).toBe('2026-12-21');
    expect(formatWhatsappLogsLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('maps HTTP statuses and backend domain error codes to safe localized error keys', () => {
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(401, 'ERR'))).toBe('UNAUTHORIZED');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(403, 'ERR'))).toBe('FORBIDDEN');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(404, 'ERR'))).toBe('NOT_FOUND');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(409, 'ERR'))).toBe('CONFLICT');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(429, 'ERR'))).toBe('RATE_LIMITED');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(500, 'ERR'))).toBe('SERVER_ERROR');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(502, 'INVALID_RESPONSE_SCHEMA'))).toBe('INVALID_RESPONSE_SCHEMA');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(400, 'MANAGER.WA_LOGS.FORBIDDEN'))).toBe('FORBIDDEN');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(400, 'MANAGER.WA_LOGS.NOT_FOUND'))).toBe('NOT_FOUND');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(400, 'MANAGER.WA_LOGS.CONFLICT'))).toBe('CONFLICT');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(400, 'IDEMPOTENCY.KEY_CONFLICT'))).toBe('CONFLICT');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(400, 'IDEMPOTENCY.REQUEST_IN_PROGRESS'))).toBe('CONFLICT');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(400, 'MANAGER.WA_LOGS.DATABASE_UNAVAILABLE'))).toBe('SERVER_ERROR');
    expect(resolveWhatsappLogsErrorKey(new WhatsappLogsRequestError(400, 'MANAGER.WA_LOGS.TRANSACTION_FAILED'))).toBe('SERVER_ERROR');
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
