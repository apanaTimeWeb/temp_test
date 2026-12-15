import {
  createAdminWhatsappTemplate,
  deleteAdminWhatsappTemplate,
  fetchAdminWhatsappTemplates,
  updateAdminWhatsappTemplate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import { describe, expect, it, vi } from 'vitest';

const { apiFetchMock } = vi.hoisted(() => ({ apiFetchMock: vi.fn() }));

vi.mock('@/lib/api', () => ({
  apiFetch: apiFetchMock,
  createIdempotencyKey: () => 'idem-wa-tpl-test-key',
}));

describe('Admin Communication WhatsApp Templates Preview & Dispatch', () => {
  const defaultTemplates = [
    {
      id: 'welcome',
      labelKey: 'WHATSAPP_TEMPLATE_WELCOME',
      body: 'Hello {name}, welcome to {libraryname}! Your seat is {seat}.',
      category: 'Onboarding',
      triggerEvent: 'Student admission confirmed',
    },
    {
      id: 'fee_reminder',
      labelKey: 'WHATSAPP_TEMPLATE_FEE_REMINDER',
      body: 'Dear {name}, your fee of ₹{amount} is due on {duedate}.',
      category: 'Finance',
      triggerEvent: '3 days before due date',
    },
  ];

  it('formats preview with dynamic variable replacements', () => {
    const template = defaultTemplates[0]!;
    const formatted = template.body
      .replace(/{name}/g, 'Rahul Sharma')
      .replace(/{libraryname}/g, 'Smart Library')
      .replace(/{seat}/g, 'S-08');

    expect(formatted).toBe('Hello Rahul Sharma, welcome to Smart Library! Your seat is S-08.');
    expect(formatted).not.toContain('{name}');
    expect(formatted).not.toContain('{seat}');
  });

  it('supports adding a new custom template to templates state', () => {
    const newTemplate = {
      id: `custom_${Date.now()}`,
      labelKey: 'Night Shift Expiry Warning',
      icon: '💬',
      category: 'Shifts',
      triggerEvent: 'Night shift expiry in 2 days',
      body: 'Hello {name}, your night shift at {libraryname} expires on {duedate}.',
    };

    const updatedList = [newTemplate, ...defaultTemplates];
    expect(updatedList).toHaveLength(3);
    expect(updatedList[0]?.labelKey).toBe('Night Shift Expiry Warning');
    expect(updatedList[0]?.category).toBe('Shifts');
  });

  it('supports editing an existing template in state', () => {
    const templateToEdit = defaultTemplates[1]!;
    const edited = {
      ...templateToEdit,
      body: 'Urgent: Dear {name}, please clear your outstanding fee ₹{amount} immediately.',
      triggerEvent: 'On due date at 10 AM',
    };

    const updatedList = defaultTemplates.map((t) => (t.id === edited.id ? edited : t));
    const found = updatedList.find((t) => t.id === 'fee_reminder');
    expect(found?.body).toContain('Urgent: Dear {name}');
    expect(found?.triggerEvent).toBe('On due date at 10 AM');
  });

  it('creates a live WhatsApp Web dispatch link with encoded body', () => {
    const phone = '9876543210';
    const body = 'Hello Rahul Sharma, your fee of ₹1,000 is due on 25-Apr-2026.';
    const waUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(body)}`;
    expect(waUrl).toBe(
      'https://wa.me/919876543210?text=Hello%20Rahul%20Sharma%2C%20your%20fee%20of%20%E2%82%B91%2C000%20is%20due%20on%2025-Apr-2026.',
    );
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
      '/api/v1/admin/communication/whatsapp/templates?category=Onboarding&search=welcome&limit=100',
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
