import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/config/manager_communication_whatsapp_templates.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchManagerWhatsappTemplates() {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST, { method: 'GET' });
}
