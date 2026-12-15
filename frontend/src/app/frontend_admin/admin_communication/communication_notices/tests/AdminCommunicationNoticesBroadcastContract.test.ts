import {
  broadcastAdminCommunicationNotice,
  createAdminCommunicationNotice,
  deleteAdminCommunicationNotice,
  fetchAdminCommunicationNotices,
  updateAdminCommunicationNotice,
} from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices_api';
import { AdminCommunicationNoticeSchema } from '@/app/frontend_admin/admin_communication/communication_notices/schemas/AdminCommunicationNoticesSchema';
import { mapApiNoticesToUi, normalizeNoticePriority } from '@/app/frontend_admin/admin_communication/communication_notices/utils/AdminCommunicationNoticesDateUtils';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/app/frontend_admin/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'idem-notices-test-key',
}));

const apiFetchMock = vi.mocked(apiFetch);

describe('Admin Communication Notices Broadcast Contract', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  it('validates multi-channel broadcast checkboxes in Notice schema', () => {
    const validNotice = {
      title: 'Library Closed on Sunday',
      message: 'Maintenance scheduled from 8 AM to 6 PM',
      validTill: '2026-05-01',
      targetBranch: 'Downtown',
      sendWhatsApp: true,
      sendEmail: true,
      sendSms: false,
    };

    const parsed = AdminCommunicationNoticeSchema.safeParse(validNotice);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.sendWhatsApp).toBe(true);
      expect(parsed.data.sendEmail).toBe(true);
      expect(parsed.data.sendSms).toBe(false);
    }
  });

  it('allows omitting channels for database-only notices', () => {
    const dbOnlyNotice = {
      title: 'Notice for noticeboard only',
      message: 'Silence please',
      validTill: '2026-06-01',
    };
    const parsed = AdminCommunicationNoticeSchema.safeParse(dbOnlyNotice);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.sendWhatsApp).toBeUndefined();
    }
  });

  it('preserves canonical STANDARD | URGENT | EMERGENCY priorities across API mapping', () => {
    expect(normalizeNoticePriority('EMERGENCY')).toBe('EMERGENCY');
    expect(normalizeNoticePriority('URGENT')).toBe('URGENT');
    expect(normalizeNoticePriority('STANDARD')).toBe('STANDARD');

    const mapped = mapApiNoticesToUi([
      {
        id: 'n-1',
        branchId: 'b-1',
        branchName: 'Karol Bagh Central',
        title: 'Weather Closure',
        message: 'Closed due to rain',
        priority: 'EMERGENCY',
        channels: ['WHATSAPP', 'SMS'],
        createdAt: '2026-06-01T10:00:00.000Z',
        validTill: '2099-12-31',
      },
      {
        id: 'n-2',
        branchId: 'b-2',
        branchName: 'Mukherjee Nagar',
        title: 'Power Check',
        message: 'Generator test',
        priority: 'URGENT',
        channels: ['EMAIL'],
        createdAt: '2026-06-01T10:00:00.000Z',
        validTill: '2020-01-01',
      },
    ]);

    expect(mapped[0]?.priority).toBe('EMERGENCY');
    expect(mapped[0]?.isEmergency).toBe(true);
    expect(mapped[0]?.branchId).toBe('b-1');
    expect(mapped[0]?.channels).toEqual(['whatsapp', 'sms']);
    expect(mapped[0]?.status).toBe('Active');
    expect(mapped[1]?.priority).toBe('URGENT');
    expect(mapped[1]?.isEmergency).toBe(false);
    expect(mapped[1]?.status).toBe('Expired');
  });

  it('forwards branchId, search, limit and idempotency keys across notices API endpoints', async () => {
    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      statusCode: 200,
      data: [
        {
          id: 'n-1',
          branchId: 'br-1',
          branchName: 'Karol Bagh Central',
          title: 'Rain Alert',
          message: 'Stay safe',
          priority: 'EMERGENCY',
          channels: ['WHATSAPP'],
          createdAt: '2026-06-01T10:00:00.000Z',
          validTill: '2099-12-31',
        },
      ],
    });

    const list = await fetchAdminCommunicationNotices({ branchId: 'br-1', search: 'rain', priority: 'EMERGENCY', limit: 100 });
    expect(list).toHaveLength(1);
    expect(apiFetchMock).toHaveBeenCalledWith(
      '/api/v1/admin/communication/notices?branchId=br-1&priority=EMERGENCY&search=rain&limit=100',
    );

    apiFetchMock.mockResolvedValue({ success: true, data: { id: 'n-1', recipientCount: 10 } });

    await createAdminCommunicationNotice({
      branchId: 'br-1',
      title: 'Emergency Alert',
      message: 'Details',
      validTill: '2026-12-31',
      priority: 'EMERGENCY',
      channels: ['WHATSAPP', 'SMS'],
    });
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/communication/notices',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-notices-test-key' }),
    );

    await updateAdminCommunicationNotice('n-1', { title: 'Updated', priority: 'URGENT' });
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/communication/notices/n-1',
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-notices-test-key' }),
    );

    await broadcastAdminCommunicationNotice('n-1');
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/communication/notices/n-1/broadcast',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-notices-test-key' }),
    );

    await deleteAdminCommunicationNotice('n-1');
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/communication/notices/n-1',
      expect.objectContaining({ method: 'DELETE', idempotencyKey: 'idem-notices-test-key' }),
    );
  });
});
