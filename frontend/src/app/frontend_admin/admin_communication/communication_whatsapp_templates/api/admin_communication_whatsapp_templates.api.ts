import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/config/admin_communication_whatsapp_templates.url_config';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { z } from 'zod';

const RawWhatsappTemplateRowSchema = z.record(z.unknown());
const RawWhatsappTemplatesPayloadSchema = z.union([
  z.array(RawWhatsappTemplateRowSchema),
  z.object({ items: z.array(RawWhatsappTemplateRowSchema) }).passthrough(),
]);

export async function fetchAdminWhatsappTemplates(params?: {
  category?: string;
  search?: string;
}): Promise<AdminCommunicationWhatsappTemplate[]> {
  const sp = new URLSearchParams();
  if (params?.category && params.category !== 'ALL') {
    sp.set('category', params.category);
  }
  if (params?.search?.trim()) {
    sp.set('search', params.search.trim());
  }
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load WhatsApp templates');
  }

  const parsed = RawWhatsappTemplatesPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new Error('Invalid WhatsApp templates payload returned from server.');
  }

  const rows = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  return rows as unknown as AdminCommunicationWhatsappTemplate[];
}

export async function createAdminWhatsappTemplate(
  body: {
    templateKey: string;
    title: string;
    category: string;
    icon: string;
    triggerEvent?: string;
    body: string;
    dispatchMode: string;
  },
  idempotencyKey?: string,
) {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to create template');
  }
  return res.data;
}

export async function updateAdminWhatsappTemplate(
  id: string,
  body: {
    title: string;
    category: string;
    triggerEvent?: string;
    body: string;
  },
  idempotencyKey?: string,
) {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to update template');
  }
  return res.data;
}
