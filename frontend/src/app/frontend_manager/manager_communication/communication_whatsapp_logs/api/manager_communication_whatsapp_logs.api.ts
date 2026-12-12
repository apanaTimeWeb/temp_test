import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/config/manager_communication_whatsapp_logs.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchManagerWhatsappLogs() {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST, { method: 'GET' });
}
