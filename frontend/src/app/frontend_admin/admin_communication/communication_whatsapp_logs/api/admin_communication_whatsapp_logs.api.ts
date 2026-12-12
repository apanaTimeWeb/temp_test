import { ADMIN_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/config/admin_communication_whatsapp_logs.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminWhatsappLogs(branchId?: string) {
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.LIST}${qs}`, { method: 'GET' });
}

export async function retryAdminWhatsappLog(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ status: 'SENT' }),
  });
}
