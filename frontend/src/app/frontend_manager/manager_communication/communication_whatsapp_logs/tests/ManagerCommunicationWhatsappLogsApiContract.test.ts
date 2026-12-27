import {
  exportManagerWhatsappLogsReport,
  fetchManagerWhatsappLogs,
  resendManagerWhatsappLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.api';
import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/config/manager_communication_whatsapp_logs.url_config';
import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/mocks/scenarios/manager_communication_whatsapp_logs.scenarios';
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

describe('manager_communication_whatsapp_logs.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain rows via Zod schema on fetchManagerWhatsappLogs', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS.backendRows,
    });

    const res = await fetchManagerWhatsappLogs({ status: 'DELIVERED' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2);
      expect(res.data[0].student).toBe('Aarav Sharma');
      expect(res.data[0].status).toBe('Delivered');
      expect(res.data[1].status).toBe('Failed');
      expect(res.data[1].error).toBe('Recipient not on WhatsApp');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}?limit=100&status=DELIVERED`,
      { method: 'GET' },
    );
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { bad: true },
    });

    const res = await fetchManagerWhatsappLogs();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on resendManagerWhatsappLog', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Queued',
      requestId: 'req-2',
      data: { ...MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS.backendRows[1], status: 'PENDING' },
    });

    const res = await resendManagerWhatsappLog('wa-2', 'idem-resend-1');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.status).toBe('Pending');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.RESEND('wa-2'),
      { method: 'POST', idempotencyKey: 'idem-resend-1' },
    );
  });

  it('validates CSV export payload on exportManagerWhatsappLogsReport', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { filename: 'wa-logs.csv', csv: 'id,status\nwa-1,DELIVERED', count: 1 },
    });

    const res = await exportManagerWhatsappLogsReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('wa-logs.csv');
      expect(res.data.count).toBe(1);
    }
  });

  it('preserves READ status and exact unknown message types without collapsing to Sent or notice', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-read',
      data: [
        {
          id: 'wa-read-1',
          createdAt: '2026-12-20T10:00:00Z',
          studentName: 'Meera',
          recipientPhone: '••••••1234',
          messageType: 'test_template',
          dispatchMode: 'MANUAL_FREE_WEB',
          messageContent: 'Hello',
          status: 'READ',
        },
      ],
    });
    const res = await fetchManagerWhatsappLogs();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].status).toBe('Read');
      expect(res.data[0].type).toBe('test_template');
    }
  });

  it('forwards UNKNOWN dispatchMode filter and reports isTruncated past 20x100 cap', async () => {
    mockApiFetch.mockResolvedValue({
      success: true,
      message: 'OK',
      requestId: 'req-unk',
      data: Array.from({ length: 100 }, (_, i) => ({
        id: `wa-u-${i}`,
        createdAt: '2026-12-20T10:00:00Z',
        studentName: 'Meera',
        recipientPhone: '••••••1234',
        messageType: 'notice',
        dispatchMode: 'LEGACY_GATEWAY',
        messageContent: 'Hello',
        status: 'SENT',
      })),
      meta: { total: 2250, page: 1, limit: 100, totalPages: 23, hasNextPage: true },
    });

    const res = await fetchManagerWhatsappLogs({ dispatchMode: 'UNKNOWN' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      `${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}?limit=100&dispatchMode=UNKNOWN`,
      { method: 'GET' },
    );
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2000);
      expect(res.isTruncated).toBe(true);
      expect(res.totalCount).toBe(2250);
    }
  });
});
