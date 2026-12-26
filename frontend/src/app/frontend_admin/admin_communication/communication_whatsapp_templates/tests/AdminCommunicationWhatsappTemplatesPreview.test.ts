import {
  createAdminWhatsappTemplate,
  deleteAdminWhatsappTemplate,
  fetchAdminWhatsappTemplates,
  updateAdminWhatsappTemplate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import {
  formatAdminWhatsappTemplatePreview,
  isAdminCommunicationPhoneNumberValid,
  resolveAdminWhatsappTemplateLabel,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/AdminCommunicationWhatsappTemplatesWhatsappPhoneUtils';
import { resolveAdminCommunicationWhatsappTemplatesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/resolveAdminCommunicationWhatsappTemplatesErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it, vi } from 'vitest';

const { apiFetchMock } = vi.hoisted(() => ({ apiFetchMock: vi.fn() }));

vi.mock('@/lib/api', () => ({
  apiFetch: apiFetchMock,
  createIdempotencyKey: () => 'idem-wa-tpl-test-key',
}));

describe('Admin Communication WhatsApp Templates Utils, Error Sanitizer & API Contracts', () => {
  it('replaces dynamic placeholders via formatAdminWhatsappTemplatePreview and handles special regex chars', () => {
    const raw = 'Hello {name}, welcome to {libraryname}! Seat {seat}, plan {planname}, fee ₹{amount} due {duedate} ({phone}).';
    const formatted = formatAdminWhatsappTemplatePreview(raw, 'Smart $& Library');

    expect(formatted).toBe(
      'Hello Rahul Sharma, welcome to Smart $& Library! Seat S-08, plan Full Day Dedicated, fee ₹1,000 due 25-Apr-2026 (+91 98765 43210).',
    );
    expect(formatted).not.toContain('{name}');
    expect(formatted).not.toContain('{libraryname}');
    expect(formatted).not.toContain('{seat}');
  });

  it('validates phone numbers accurately using isAdminCommunicationPhoneNumberValid', () => {
    expect(isAdminCommunicationPhoneNumberValid('+91 98765-43210')).toBe(true);
    expect(isAdminCommunicationPhoneNumberValid('9876543')).toBe(true);
    expect(isAdminCommunicationPhoneNumberValid('12345')).toBe(false);
    expect(isAdminCommunicationPhoneNumberValid('abc9876543210')).toBe(false);
    expect(isAdminCommunicationPhoneNumberValid('   ')).toBe(false);
  });

  it('resolves custom title, translated key, and fallback safely via resolveAdminWhatsappTemplateLabel', () => {
    const t = (key: string) => (key === 'WHATSAPP_TEMPLATE_WELCOME' ? 'Welcome Message' : `ADMIN_COMMUNICATION.${key}`);
    expect(
      resolveAdminWhatsappTemplateLabel(
        { id: '1', labelKey: 'WHATSAPP_TEMPLATE_WELCOME', customTitle: 'Custom Welcome', icon: '💬', body: 'Hi' },
        t,
      ),
    ).toBe('Custom Welcome');
    expect(
      resolveAdminWhatsappTemplateLabel(
        { id: '2', labelKey: 'WHATSAPP_TEMPLATE_WELCOME', icon: '💬', body: 'Hi' },
        t,
      ),
    ).toBe('Welcome Message');
    expect(
      resolveAdminWhatsappTemplateLabel({ id: '3', labelKey: 'UNKNOWN_KEY', icon: '💬', body: 'Hi' }, t),
    ).toBe('UNKNOWN_KEY');
    expect(
      resolveAdminWhatsappTemplateLabel({ id: '4', labelKey: '', icon: '💬', body: 'Hi' }, t),
    ).toBe('Untitled Template');
  });

  it('sanitizes internal SQL/stack errors and maps timeout/network codes cleanly', () => {
    const custom = {
      network: 'No network',
      timeout: 'Timed out',
      generic: 'Safe fallback',
    };
    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(
        new ApiResponseError('postgres syntax error at SELECT * FROM secret', {
          errorCode: 'DB_ERROR',
          statusCode: 500,
          requestId: 'r-1',
        }),
        custom,
      ),
    ).toBe('Safe fallback');

    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(
        new ApiResponseError('timeout', {
          errorCode: 'TIMEOUT',
          statusCode: 408,
          requestId: 'r-2',
        }),
        custom,
      ),
    ).toBe('Timed out');

    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(
        new ApiResponseError('offline', {
          errorCode: 'NETWORK_ERROR',
          statusCode: 0,
          requestId: 'r-3',
        }),
        custom,
      ),
    ).toBe('No network');

    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(
        new ApiResponseError('Template title already exists.', {
          errorCode: 'CONFLICT',
          statusCode: 409,
          requestId: 'r-4',
        }),
        custom,
      ),
    ).toBe('Template title already exists.');
  });

  it('normalizes backend AUTO_API_SINGLE dispatchMode and forwards create/update/delete contracts', async () => {
    apiFetchMock.mockReset();
    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-wt-1',
      data: [
        {
          id: 'tpl-1',
          templateKey: 'welcome',
          title: 'Welcome Message',
          category: 'Onboarding',
          icon: null,
          body: 'Welcome {name}!',
          triggerEvent: 'Member Joined',
          dispatchMode: 'AUTO_API_SINGLE',
        },
      ],
    });

    const list = await fetchAdminWhatsappTemplates({ category: 'Onboarding', search: 'welcome' });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: 'tpl-1',
      templateKey: 'welcome',
      customTitle: 'Welcome Message',
      icon: '💬',
      dispatchMode: 'auto_api_single',
    });
    expect(apiFetchMock).toHaveBeenCalledWith(
      '/api/v1/admin/communication/whatsapp/templates?category=Onboarding&search=welcome&page=1&limit=100',
      { method: 'GET' },
    );

    apiFetchMock.mockResolvedValue({ success: true, data: { id: 'tpl-1' } });

    await createAdminWhatsappTemplate({
      templateKey: 'fee_due',
      title: 'Fee Due',
      category: 'Finance',
      icon: '💰',
      body: 'Hi {name}',
      dispatchMode: 'auto_api_single',
    });
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/communication/whatsapp/templates',
      expect.objectContaining({
        method: 'POST',
        idempotencyKey: 'idem-wa-tpl-test-key',
        body: expect.stringContaining('"dispatchMode":"AUTO_API_SINGLE"'),
      }),
    );

    await updateAdminWhatsappTemplate('tpl-1', {
      title: 'Welcome Updated',
      category: 'Onboarding',
      body: 'Hi {name}',
      dispatchMode: 'manual_free_web',
    });
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/communication/whatsapp/templates/tpl-1',
      expect.objectContaining({
        method: 'PATCH',
        idempotencyKey: 'idem-wa-tpl-test-key',
        body: expect.stringContaining('"dispatchMode":"MANUAL_FREE_WEB"'),
      }),
    );

    await deleteAdminWhatsappTemplate('tpl-1');
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/communication/whatsapp/templates/tpl-1',
      expect.objectContaining({
        method: 'DELETE',
        idempotencyKey: 'idem-wa-tpl-test-key',
      }),
    );
  });
});
