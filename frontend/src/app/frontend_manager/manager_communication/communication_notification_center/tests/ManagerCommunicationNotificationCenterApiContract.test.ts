import {
  clearAllManagerNotifications,
  dismissManagerNotification,
  fetchManagerNotificationMembers,
  fetchManagerNotifications,
  fetchManagerQuickTemplates,
  markManagerNotificationRead,
  sendManagerNotification,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.api';
import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_manager/manager_communication/communication_notification_center/config/manager_communication_notification_center.url_config';
import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS } from '@/app/frontend_manager/manager_communication/communication_notification_center/mocks/scenarios/manager_communication_notification_center.scenarios';
import * as apiModule from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    apiFetch: vi.fn(),
  };
});

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_communication_notification_center.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates notifications list via Zod schema on fetchManagerNotifications', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.notifications,
    });

    const res = await fetchManagerNotifications();
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}?limit=100`,
      { method: 'GET' },
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0].id).toBe('notif-1');
    }
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { bad: true },
    });

    const res = await fetchManagerNotifications();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on markManagerNotificationRead and clearAllManagerNotifications', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: { ...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.notifications[0], isRead: true },
    });
    const readRes = await markManagerNotificationRead('notif-1', 'idem-read-1');
    expect(readRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ('notif-1'),
      { method: 'PATCH', idempotencyKey: 'idem-read-1', body: JSON.stringify({ isRead: true }) },
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2b',
      data: { ...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.notifications[0], isRead: false },
    });
    const unreadRes = await markManagerNotificationRead('notif-1', 'idem-unread-1', false);
    expect(unreadRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ('notif-1'),
      { method: 'PATCH', idempotencyKey: 'idem-unread-1', body: JSON.stringify({ isRead: false }) },
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { cleared: true },
    });
    const clearRes = await clearAllManagerNotifications('idem-clear-2');
    expect(clearRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.CLEAR_ALL,
      { method: 'POST', idempotencyKey: 'idem-clear-2' },
    );
  });

  it('validates members directory via Zod schema', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.members,
    });

    const res = await fetchManagerNotificationMembers();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].id).toBe('mem-1');
      expect(res.data[0].memberCode).toBe('LIB-1001');
      expect(res.data[0].seat).toBe('A-10');
    }
  });

  it('sends notification with idempotencyKey and handles nullable icon/actionLink rows', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Sent',
      requestId: 'req-5',
      data: {
        id: 'notif-99',
        title: 'LIB-1001',
        message: 'Fee reminder',
        category: 'Due reminder',
        icon: 'WhatsApp',
        actionLink: null,
        isRead: false,
        createdAt: '2026-12-15T10:00:00Z',
      },
    });
    const sendRes = await sendManagerNotification(
      { recipient: 'LIB-1001', type: 'Due reminder', channel: 'WhatsApp', message: 'Fee reminder' },
      'idem-send-1',
    );
    expect(sendRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.SEND,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-send-1' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Dismissed',
      requestId: 'req-6',
      data: { deleted: true, id: 'notif-99' },
    });
    const dismissRes = await dismissManagerNotification('notif-99', 'idem-del-1');
    expect(dismissRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.DISMISS('notif-99'),
      { method: 'DELETE', idempotencyKey: 'idem-del-1' },
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-7',
      data: [
        {
          id: 'tpl-1',
          templateKey: 'fee_due',
          title: 'Fee Due Reminder',
          category: 'Due reminder',
          body: 'Please clear your fee dues.',
        },
      ],
    });
    const tplRes = await fetchManagerQuickTemplates();
    expect(tplRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.QUICK_TEMPLATES,
      { method: 'GET' },
    );
  });

  it('sets isTruncated and totalCount when meta.total exceeds collected rows past 20x100 cap', async () => {
    mockApiFetch.mockResolvedValue({
      success: true,
      message: 'OK',
      requestId: 'req-cap',
      data: Array.from({ length: 100 }, (_, i) => ({
        ...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.notifications[0],
        id: `notif-${i}`,
      })),
      meta: { total: 2500, page: 1, limit: 100, totalPages: 25, hasNextPage: true },
    });

    const res = await fetchManagerNotifications(undefined, 'history');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2000);
      expect(res.isTruncated).toBe(true);
      expect(res.totalCount).toBe(2500);
    }
  });
});
