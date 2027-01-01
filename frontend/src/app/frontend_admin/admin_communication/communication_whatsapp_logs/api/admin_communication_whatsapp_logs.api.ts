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
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const pSp = new URLSearchParams(sp);
    pSp.set('page', String(page));
    pSp.set('limit', String(limit));
    const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.LIST}?${pSp.toString()}`, { method: 'GET' });
    if (!res.success) throwWhatsappLogApiError(res, 'Failed to load WhatsApp logs');
    const parsed = RawWhatsappLogsPayloadSchema.safeParse(res.data);
    if (!parsed.success) throw new Error('Invalid WhatsApp logs payload returned from server.');
    return { rows: Array.isArray(parsed.data) ? parsed.data : parsed.data.items, meta: res.meta };
  };
  const first = await fetchOne(1);
  const byId = new Map<string, (typeof first.rows)[number]>();
  first.rows.forEach((r, i) => byId.set(String(r.id ?? `0-${i}`), r));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) {
    const next = await fetchOne(p);
    next.rows.forEach((r, i) => byId.set(String(r.id ?? `${p}-${i}`), r));
  }
  const rows = Array.from(byId.values());
  return rows.map((r) => {
    const st = String(r.status ?? '').trim().toUpperCase();
    const status: AdminCommunicationWhatsappLog['status'] =
      st === 'READ' ? 'Read'
        : st === 'DELIVERED' ? 'Delivered'
          : st === 'FAILED' ? 'Failed'
            : st === 'SENT' ? 'Sent'
              : st === 'PENDING' || st === 'QUEUED' ? 'Pending'
                : 'Unknown';
    const modeRaw = String(r.dispatchMode ?? '').trim().toLowerCase();
    const rawSentAt = String(r.sentAt ?? r.createdAt ?? '').trim();
    const sentDate = rawSentAt ? new Date(rawSentAt) : null;
    const sentAt = sentDate && !Number.isNaN(sentDate.getTime())
      ? `${sentDate.getFullYear()}-${String(sentDate.getMonth() + 1).padStart(2, '0')}-${String(sentDate.getDate()).padStart(2, '0')} ${String(sentDate.getHours()).padStart(2, '0')}:${String(sentDate.getMinutes()).padStart(2, '0')}`
      : rawSentAt.slice(0, 16).replace('T', ' ');
    const msgText = String(r.messageContent ?? r.messagePreview ?? r.message ?? '');
    return {
      id: String(r.id ?? ''),
      branchId: r.branchId ? String(r.branchId) : undefined,
      student: displayValue(r.studentName ?? r.recipientName),
      phone: displayValue(r.recipientPhone ?? r.phone),
      type: String(r.messageType ?? r.type ?? 'notice') as AdminCommunicationWhatsappLog['type'],
      message: msgText,
      dateTime: sentAt,
      status,
      error: typeof r.errorMessage === 'string' ? r.errorMessage : '',
      dispatchMode: modeRaw.includes('auto') ? 'auto_api_single' : 'manual_free_web',
      branch: typeof r.branchName === 'string' ? r.branchName : undefined,
    };
  });
}

export interface AdminCommunicationWhatsappLogsSummary {
  total: number;
  delivered: number;
  inTransit: number;
  failed: number;
}

const RawWhatsappLogsSummarySchema = z.object({
  total: z.coerce.number().int().min(0).default(0),
  delivered: z.coerce.number().int().min(0).default(0),
  inTransit: z.coerce.number().int().min(0).default(0),
  failed: z.coerce.number().int().min(0).default(0),
});

export async function fetchAdminWhatsappLogsSummary(params?: {
  branchId?: string;
}): Promise<AdminCommunicationWhatsappLogsSummary> {
  const sp = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    sp.set('branchId', params.branchId);
  }
  const qs = sp.toString();
  const url = qs ? `${ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.SUMMARY}?${qs}` : ADMIN_COMMUNICATION_WHATSAPP_LOGS_API.SUMMARY;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) throwWhatsappLogApiError(res, 'Failed to load WhatsApp logs summary');
  const parsed = RawWhatsappLogsSummarySchema.safeParse(res.data);
  if (!parsed.success) throw new Error('Invalid WhatsApp logs summary payload returned from server.');
  return parsed.data;
}

export async function retryAdminWhatsappLog(_id: string, _idempotencyKey?: string): Promise<never> {
  throw new Error('In-place FAILED -> SENT retry is disabled to preserve audit evidence. Re-dispatch requires a connected WhatsApp provider queue.');
}
