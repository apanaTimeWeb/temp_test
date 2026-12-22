import { ADMIN_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/config/admin_communication_whatsapp_logs.url_config';
import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ApiResponseError, type ApiFailure } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';
import { z } from 'zod';

function throwWhatsappLogApiError(res: ApiFailure, fallback: string): never {
  throw new ApiResponseError(res.message || fallback, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
    validationErrors: res.validationErrors,
  });
}

const RawWhatsappLogRowSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    branchId: z.string().nullable().optional(),
    branchName: z.string().nullable().optional(),
    studentName: z.string().nullable().optional(),
    recipientName: z.string().nullable().optional(),
    recipientPhone: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
    messageType: z.string().nullable().optional(),
    type: z.string().nullable().optional(),
    dispatchMode: z.string().nullable().optional(),
    messageContent: z.string().nullable().optional(),
    messagePreview: z.string().nullable().optional(),
    message: z.string().nullable().optional(),
    errorMessage: z.string().nullable().optional(),
    sentAt: z.string().nullable().optional(),
    createdAt: z.string().nullable().optional(),
  })
  .passthrough();

const RawWhatsappLogsPayloadSchema = z.union([
  z.array(RawWhatsappLogRowSchema),
  z.object({ items: z.array(RawWhatsappLogRowSchema) }).passthrough(),
]);

function normalizeStatusQueryParam(status?: string): string | undefined {
  const upper = status?.trim().toUpperCase();
  if (!upper || upper === 'ALL') return undefined;
  return upper === 'PENDING' ? 'QUEUED' : upper;
}

export async function fetchAdminWhatsappLogs(params?: {
  branchId?: string;
  status?: string;
  messageType?: string;
  dispatchMode?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  limit?: number;
}): Promise<AdminCommunicationWhatsappLog[]> {
  const sp = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    sp.set('branchId', params.branchId);
  }
  const normalizedStatus = normalizeStatusQueryParam(params?.status);
  if (normalizedStatus) {
    sp.set('status', normalizedStatus);
  }
  if (params?.messageType && params.messageType !== 'All') {
    sp.set('messageType', params.messageType);
  }
  if (params?.dispatchMode && params.dispatchMode !== 'All') {
    sp.set('dispatchMode', params.dispatchMode);
  }
  if (params?.dateFrom?.trim()) {
    sp.set('dateFrom', params.dateFrom.trim().slice(0, 10));
  }
  if (params?.dateTo?.trim()) {
    sp.set('dateTo', params.dateTo.trim().slice(0, 10));
  }
  if (params?.search?.trim()) {
    sp.set('search', params.search.trim());
  }
  sp.set('limit', String(params?.limit ?? 100));
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) throwWhatsappLogApiError(res, 'Failed to load WhatsApp logs');

  const parsed = RawWhatsappLogsPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new Error('Invalid WhatsApp logs payload returned from server.');
  }

  const rows = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  return rows.map((r) => {
    const st = String(r.status ?? 'SENT').trim().toUpperCase();
    const status: AdminCommunicationWhatsappLog['status'] =
      st === 'DELIVERED' || st === 'READ' ? 'Delivered' : st === 'FAILED' ? 'Failed' : st === 'PENDING' || st === 'QUEUED' ? 'Pending' : 'Sent';
    const modeRaw = String(r.dispatchMode ?? '').trim().toLowerCase();
    const sentAt = String(r.sentAt ?? r.createdAt ?? '').slice(0, 16).replace('T', ' ');
    const msgText = String(r.messageContent ?? r.messagePreview ?? r.message ?? '');
    return {
      id: String(r.id ?? ''),
      branchId: r.branchId ? String(r.branchId) : undefined,
      student: displayValue(r.studentName ?? r.recipientName),
      phone: displayValue(r.recipientPhone ?? r.phone),
      type: String(r.messageType ?? r.type ?? 'notice') as AdminCommunicationWhatsappLog['type'],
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
  if (!res.success) throwWhatsappLogApiError(res, 'Failed to retry WhatsApp delivery.');
  return res.data;
}
