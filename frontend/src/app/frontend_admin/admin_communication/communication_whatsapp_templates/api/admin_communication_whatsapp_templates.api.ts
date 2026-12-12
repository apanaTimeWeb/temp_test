import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/config/admin_communication_whatsapp_templates.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminWhatsappTemplates() {
  return apiFetch<unknown>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST, { method: 'GET' });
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
  return apiFetch<Record<string, unknown>>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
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
  idempotencyKey?: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
