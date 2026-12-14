import { ADMIN_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/config/admin_communication_whatsapp_logs.url_config';
import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { displayValue } from '@/lib/display_value';
import { z } from 'zod';

const RawWhatsappLogRowSchema = z.record(z.unknown());
const RawWhatsappLogsPayloadSchema = z.union([
  z.array(RawWhatsappLogRowSchema),
  z.object({ items: z.array(RawWhatsappLogRowSchema) }).passthrough(),
]);

export async function fetchAdminWhatsappLogs(params?: {
  branchId?: string;
  status?: string;
  messageType?: string;
  search?: string;
}): Promise<AdminCommunicationWhatsappLog[]> {
  const sp = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    sp.set('branchId', params.branchId);
  }
  if (params?.status && params.status.trim().toLowerCase() !== 'all') {
    sp.set('status', params.status.trim().toUpperCase());
  }
  if (params?.messageType && params.messageType !== 'All') {
    sp.set('messageType', params.messageType);
  }
  if (params?.search?.trim()) {
    sp.set('search', params.search.trim());
  }
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load WhatsApp logs');
  }

  const parsed = RawWhatsappLogsPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new Error('Invalid WhatsApp logs payload returned from server.');
  }

  const rows = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  return rows.map((r) => {
    const st = String(r.status ?? 'SENT').trim().toUpperCase();
    const status: AdminCommunicationWhatsappLog['status'] =
      st === 'DELIVERED' || st === 'READ' ? 'Delivered' : st === 'FAILED' ? 'Failed' : st === 'PENDING' ? 'Pending' : 'Sent';
    const modeRaw = String(r.dispatchMode ?? '').trim().toLowerCase();
    const sentAt = String(r.sentAt ?? r.createdAt ?? '').slice(0, 16).replace('T', ' ');
    const msgText = String(r.messagePreview ?? r.message ?? '');
    return {
      id: String(r.id ?? ''),
      student: displayValue(r.studentName ?? r.recipientName),
      phone: displayValue(r.phone),
      type: String(r.messageType ?? r.type ?? 'Notice') as AdminCommunicationWhatsappLog['type'],
      messagePreview: msgText,
      message: msgText,
      dateTime: sentAt,
      status,
      sentAt,
      error: typeof r.errorMessage === 'string' ? r.errorMessage : '',
      dispatchMode: modeRaw.includes('auto') ? 'auto_api_single' : 'manual_free_web',
      branch: typeof r.branchName === 'string' ? r.branchName : undefined,
    };
  });
}

export async function retryAdminWhatsappLog(id: string, idempotencyKey?: string) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ status: 'SENT' }),
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to retry WhatsApp delivery.');
  }
  return res.data;
}
