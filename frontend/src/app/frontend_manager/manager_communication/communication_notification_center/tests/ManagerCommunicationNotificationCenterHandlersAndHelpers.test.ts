import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_manager/manager_communication/communication_notification_center/config/manager_communication_notification_center.url_config';
import { managerNotificationCenterHandlers } from '@/app/frontend_manager/manager_communication/communication_notification_center/mocks/manager_communication_notification_center_handlers/ManagerCommunicationNotificationCenterHandlers';
import {
  escapeNotificationCsvCell,
  formatNotificationLocalIsoDate,
  mapRawToHistoryRow,
  maskNotificationPhone,
  normalizeNotificationChannel,
  normalizeNotificationStatus,
  NotificationCenterRequestError,
  resolveNotificationCenterErrorKey,
  resolveNotificationCenterErrorMessage,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/utils/ManagerCommunicationNotificationCenterHelpers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer(...managerNotificationCenterHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('notification center handlers & security helpers', () => {
  it('masks member phones and neutralizes CSV formula injection', () => {
    expect(maskNotificationPhone('9876543210')).toBe('••••••3210');
    expect(maskNotificationPhone('12')).toBe('••••');
    expect(maskNotificationPhone(null)).toBe('');
    expect(escapeNotificationCsvCell('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`);
    expect(escapeNotificationCsvCell('  =CMD()')).toBe(`"'  =CMD()"`);
    expect(escapeNotificationCsvCell('@evil')).toBe(`"'@evil"`);
    expect(formatNotificationLocalIsoDate(new Date(2026, 11, 21, 0, 5, 0))).toBe('2026-12-21');
    expect(normalizeNotificationChannel('📢')).toBe('In-App');
    expect(normalizeNotificationChannel('Email')).toBe('Email');
    expect(normalizeNotificationStatus(undefined)).toBe('Queued');
    expect(normalizeNotificationStatus('PROVIDER_NOT_CONFIGURED')).toBe('Not Configured');
    const row = mapRawToHistoryRow({
      id: 'n-1',
      branchId: 'b-1',
      title: 'Broadcast',
      message: 'Body',
      category: 'General',
      icon: '📢',
      channel: 'In-App',
      recipient: 'Broadcast',
      status: 'Queued',
      isRead: false,
      createdAt: '2026-12-21T10:00:00Z',
    });
    expect(row.channel).toBe('In-App');
    expect(row.status).toBe('Queued');
    expect(row.branchId).toBe('b-1');
  });

  it('maps HTTP statuses and domain/idempotency errorCodes to safe localized error keys', () => {
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(401, 'ERR'))).toBe('UNAUTHORIZED');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(403, 'ERR'))).toBe('FORBIDDEN');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(404, 'ERR'))).toBe('NOT_FOUND');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(409, 'ERR'))).toBe('CONFLICT');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(429, 'ERR'))).toBe('RATE_LIMITED');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(500, 'ERR'))).toBe('SERVER_ERROR');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(502, 'INVALID_RESPONSE_SCHEMA'))).toBe('INVALID_RESPONSE_SCHEMA');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(undefined as unknown as number, 'MANAGER.NOTIF.FORBIDDEN'))).toBe('FORBIDDEN');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(undefined as unknown as number, 'MANAGER.NOTIF.NOT_FOUND'))).toBe('NOT_FOUND');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(undefined as unknown as number, 'MANAGER.NOTIF.CONFLICT'))).toBe('CONFLICT');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(undefined as unknown as number, 'MANAGER.NOTIF.DATABASE_UNAVAILABLE'))).toBe('SERVER_ERROR');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(undefined as unknown as number, 'MANAGER.NOTIF.TRANSACTION_FAILED'))).toBe('SERVER_ERROR');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(undefined as unknown as number, 'IDEMPOTENCY.KEY_CONFLICT'))).toBe('CONFLICT');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(undefined as unknown as number, 'IDEMPOTENCY.REQUEST_IN_PROGRESS'))).toBe('CONFLICT');
    expect(resolveNotificationCenterErrorKey(new NotificationCenterRequestError(400, 'MANAGER.NOTIF.VALIDATION_FAILED'), 'SEND_FAILED')).toBe('SEND_FAILED');
    const tErrors = (k: string) => `ERR:${k}`;
    expect(
      resolveNotificationCenterErrorMessage(
        new NotificationCenterRequestError(403, 'MANAGER.NOTIF.FORBIDDEN', 'Branch does not belong to this library'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('Branch does not belong to this library');
    expect(
      resolveNotificationCenterErrorMessage(
        new NotificationCenterRequestError(500, 'MANAGER.NOTIF.TRANSACTION_FAILED', 'SELECT * FROM admin_notifications'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('ERR:SERVER_ERROR');
  });

  it('handles populated, empty, 500, 401, 504, POST, PATCH, and DELETE MSW routes', async () => {
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}`)).status).toBe(200);
    expect((await (await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}?__testMode=empty`)).json()).data).toEqual([]);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}?__testMode=error`)).status).toBe(500);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}?__testMode=unauthorized`)).status).toBe(401);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}?__testMode=timeout`)).status).toBe(504);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.SEND}`, { method: 'POST' })).status).toBe(201);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ('n-1')}`, { method: 'PATCH' })).status).toBe(200);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.DISMISS('n-1')}`, { method: 'DELETE' })).status).toBe(200);
    expect((await fetch(`http://localhost${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.CLEAR_ALL}`, { method: 'POST' })).status).toBe(200);
  });
});
