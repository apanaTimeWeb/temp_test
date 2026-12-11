import { apiFetch, createIdempotencyKey } from '@/lib/api';

const WHATSAPP_TEMPLATES_BASE = '/api/v1/admin/communication/whatsapp/templates';

export async function fetchAdminWhatsappTemplates() {
  return apiFetch<unknown>(WHATSAPP_TEMPLATES_BASE, { method: 'GET' });
}

export async function createAdminWhatsappTemplate(body: {
  templateKey: string;
  title: string;
  category: string;
  icon: string;
  triggerEvent?: string;
  body: string;
  dispatchMode: string;
}) {
  return apiFetch<Record<string, unknown>>(WHATSAPP_TEMPLATES_BASE, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function updateAdminWhatsappTemplate(
  id: string,
  body: {
    title: string;
    category: string;
    triggerEvent?: string;
    body: string;
  },
) {
  return apiFetch<Record<string, unknown>>(`${WHATSAPP_TEMPLATES_BASE}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
