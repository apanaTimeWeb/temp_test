import {
  fetchManagerWhatsappTemplatePreview,
  fetchManagerWhatsappTemplates,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.api';
import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/config/manager_communication_whatsapp_templates.url_config';
import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/mocks/scenarios/manager_communication_whatsapp_templates.scenarios';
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

describe('manager_communication_whatsapp_templates.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain rows via Zod schema on fetchManagerWhatsappTemplates', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS.backendRows,
    });

    const res = await fetchManagerWhatsappTemplates({ category: 'billing' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2);
      expect(res.data[0].label).toBe('Fee Reminder');
      expect(res.data[0].dispatchChannel).toBe('auto_api_single');
      expect(res.data[1].dispatchChannel).toBe('manual_free_web');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?category=billing`,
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

    const res = await fetchManagerWhatsappTemplates();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('validates template preview via fetchManagerWhatsappTemplatePreview', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: {
        ...MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS.backendRows[0],
        renderedPreview: 'Hello Aarav, your fee of ₹1,500 is due on 20 Apr.',
      },
    });

    const res = await fetchManagerWhatsappTemplatePreview('tpl-1');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.renderedPreview).toContain('Aarav');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.PREVIEW('tpl-1'),
      { method: 'GET' },
    );
  });
});
