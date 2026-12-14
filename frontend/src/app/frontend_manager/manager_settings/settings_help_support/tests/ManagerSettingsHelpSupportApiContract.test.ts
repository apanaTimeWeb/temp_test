import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  createManagerHelpSupportTicket,
  fetchManagerHelpSupportAnnouncements,
  fetchManagerHelpSupportTickets,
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

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS, {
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
});
