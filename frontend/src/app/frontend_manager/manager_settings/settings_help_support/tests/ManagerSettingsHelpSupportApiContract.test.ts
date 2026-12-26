import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  createManagerHelpSupportTicket,
  fetchManagerHelpSupportAnnouncements,
  fetchManagerHelpSupportSystemStatus,
  fetchManagerHelpSupportTickets,
  replyManagerHelpSupportTicket,
  updateManagerHelpSupportTicketStatus,
} from '../api/manager_settings_help_support.api';
import { MANAGER_SETTINGS_HELP_SUPPORT_API } from '../config/manager_settings_help_support.url_config';
import { MANAGER_SETTINGS_HELP_SUPPORT_SCENARIOS } from '../mocks/scenarios/manager_settings_help_support.scenarios';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_settings_help_support.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerHelpSupportTickets validates ticket list', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_help_tkt_1',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_SETTINGS_HELP_SUPPORT_SCENARIOS.tickets,
    });

    const res = await fetchManagerHelpSupportTickets();

    expect(mockApiFetch).toHaveBeenCalledWith(`${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}`, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0].id).toBe('TKT-101');
    }
  });

  it('fetchManagerHelpSupportTickets returns 502 INVALID_RESPONSE_SCHEMA on malformed payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_help_tkt_bad',
      statusCode: 200,
      message: 'ok',
      data: { invalid: true },
    });

    const res = await fetchManagerHelpSupportTickets();

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(502);
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('fetchManagerHelpSupportAnnouncements validates announcements list', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_help_ann_1',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_SETTINGS_HELP_SUPPORT_SCENARIOS.announcements,
    });

    const res = await fetchManagerHelpSupportAnnouncements();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_HELP_SUPPORT_API.ANNOUNCEMENTS, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
  });

  it('createManagerHelpSupportTicket forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_help_create',
      statusCode: 201,
      message: 'created',
      data: { ticketNumber: 'TKT-102' },
    });

    const payload = {
      branchId: 'lib_707',
      category: 'Hardware',
      subject: 'Scanner offline',
      description: 'Scanner not responding',
      priority: 'High',
    };

    const res = await createManagerHelpSupportTicket(payload, 'idem-help-create-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_HELP_SUPPORT_API.CREATE_TICKET, {
      method: 'POST',
      idempotencyKey: 'idem-help-create-1',
      body: JSON.stringify(payload),
    });
    expect(res.success).toBe(true);
  });

  it('normalizes backend ticketCode + status and fetches platform system status', async () => {
    mockApiFetch
      .mockResolvedValueOnce({
        success: true,
        status: 200,
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440010',
            ticketCode: 'SUP-9101',
            subject: 'Biometric sync delay',
            category: 'technical',
            priority: 'High',
            status: 'IN_PROGRESS',
            createdAt: '2026-04-10T10:00:00Z',
          },
        ],
      })
      .mockResolvedValueOnce({
        success: true,
        status: 200,
        data: {
          databaseConnected: true,
          serverTimeUtc: '2026-04-10T10:00:00Z',
          services: [{ name: 'Attendance Gateway', status: 'OPERATIONAL' }],
        },
      });

    const ticketsRes = await fetchManagerHelpSupportTickets();
    expect(ticketsRes.success).toBe(true);
    if (ticketsRes.success) {
      expect(ticketsRes.data[0].id).toBe('SUP-9101');
      expect(ticketsRes.data[0].backendId).toBe('550e8400-e29b-41d4-a716-446655440010');
      expect(ticketsRes.data[0].status).toBe('In Progress');
    }

    const statusRes = await fetchManagerHelpSupportSystemStatus();
    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_HELP_SUPPORT_API.SYSTEM_STATUS, {
      method: 'GET',
    });
    expect(statusRes.success).toBe(true);
    if (statusRes.success) {
      expect(statusRes.data.databaseConnected).toBe(true);
    }
  });

  it('preserves Urgent priority, attachment metadata, unknown roles, and calls reply/status endpoints', async () => {
    mockApiFetch
      .mockResolvedValueOnce({
        success: true,
        status: 200,
        data: [{
          id: '550e8400-e29b-41d4-a716-446655440011',
          ticketCode: 'TKT-URG-1',
          subject: 'Outage',
          priority: 'URGENT',
          status: 'OPEN',
          attachmentName: 'log.pdf',
          attachmentMime: 'application/pdf',
          attachmentSizeBytes: 2048,
          messages: [{ id: 'm1', sender: 'Ops', role: 'custom_role', timestamp: '2026-04-10T10:00:00Z', text: 'Investigating' }],
          createdAt: '2026-04-10T10:00:00Z',
        }],
      })
      .mockResolvedValueOnce({
        success: true,
        status: 200,
        data: { id: '550e8400-e29b-41d4-a716-446655440011', ticketCode: 'TKT-URG-1', subject: 'Outage', priority: 'URGENT', status: 'OPEN', repliesCount: 1 },
      })
      .mockResolvedValueOnce({
        success: true,
        status: 200,
        data: { id: '550e8400-e29b-41d4-a716-446655440011', ticketCode: 'TKT-URG-1', subject: 'Outage', priority: 'URGENT', status: 'CLOSED', repliesCount: 1 },
      });

    const list = await fetchManagerHelpSupportTickets({ page: 2, limit: 100 });
    expect(mockApiFetch).toHaveBeenCalledWith(`${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}?page=2&limit=100`, { method: 'GET' });
    expect(list.success).toBe(true);
    if (list.success) {
      expect(list.data[0].priority).toBe('Urgent');
      expect(list.data[0].attachmentName).toBe('log.pdf');
      expect(list.data[0].messages?.[0].role).toBe('support_agent');
    }

    const reply = await replyManagerHelpSupportTicket('550e8400-e29b-41d4-a716-446655440011', 'Any ETA?', 'idem-reply-1');
    expect(reply.success).toBe(true);

    const closed = await updateManagerHelpSupportTicketStatus('550e8400-e29b-41d4-a716-446655440011', 'CLOSED', 'idem-close-1');
    expect(closed.success).toBe(true);
    if (closed.success) expect(closed.data.status).toBe('Closed');
  });
});
