import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/config/admin_communication_whatsapp_templates.url_config';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { z } from 'zod';

function throwTemplateApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallback: string,
): never {
  throw new ApiResponseError(res.message || fallback, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
  });
}

const RawWhatsappTemplateRowSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    templateKey: z.string().nullable().optional(),
    labelKey: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
    customTitle: z.string().nullable().optional(),
    category: z.string().nullable().optional(),
    icon: z.string().nullable().optional(),
    body: z.string().optional().default(''),
    triggerEvent: z.string().nullable().optional(),
    dispatchMode: z.string().nullable().optional(),
  })
  .passthrough();

const RawWhatsappTemplatesPayloadSchema = z.union([
  z.array(RawWhatsappTemplateRowSchema),
  z.object({ items: z.array(RawWhatsappTemplateRowSchema) }).passthrough(),
]);

function normalizeDispatchModeToUi(raw?: string | null): 'auto_api_single' | 'manual_free_web' {
  const norm = String(raw ?? '').trim().toUpperCase();
  if (!norm || norm === 'AUTO_API_SINGLE') return 'auto_api_single';
  return 'manual_free_web';
}

function normalizeDispatchModeToApi(mode?: string | null): 'AUTO_API_SINGLE' | 'MANUAL_FREE_WEB' {
  const norm = String(mode ?? '').trim().toUpperCase();
  if (!norm || norm === 'AUTO_API_SINGLE') return 'AUTO_API_SINGLE';
  return 'MANUAL_FREE_WEB';
}

export async function fetchAdminWhatsappTemplates(params?: {
  category?: string;
  search?: string;
  dispatchMode?: string;
  limit?: number;
}): Promise<AdminCommunicationWhatsappTemplate[]> {
  const sp = new URLSearchParams();
  if (params?.category && params.category !== 'ALL') {
    sp.set('category', params.category);
  }
  if (params?.dispatchMode && params.dispatchMode !== 'ALL') {
    sp.set('dispatchMode', normalizeDispatchModeToApi(params.dispatchMode));
  }
  if (params?.search?.trim()) {
    sp.set('search', params.search.trim());
  }
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const pSp = new URLSearchParams(sp);
    pSp.set('page', String(page));
    pSp.set('limit', String(limit));
    const res = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?${pSp.toString()}`, { method: 'GET' });
    if (!res.success) throwTemplateApiError(res, 'Failed to load WhatsApp templates');
    const parsed = RawWhatsappTemplatesPayloadSchema.safeParse(res.data);
    if (!parsed.success) throw new ApiResponseError('Invalid WhatsApp templates payload returned from server.');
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
  return rows.map((r) => ({
    id: String(r.id),
    templateKey: r.templateKey ?? undefined,
    labelKey: r.labelKey ?? r.templateKey ?? 'WHATSAPP_TEMPLATE_NOTICE',
    customTitle: (r.customTitle ?? r.title) || undefined,
    icon: r.icon || '💬',
    body: String(r.body ?? ''),
    category: r.category ?? undefined,
    triggerEvent: r.triggerEvent ?? undefined,
    dispatchMode: normalizeDispatchModeToUi(r.dispatchMode),
  }));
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
  const payload = {
    ...body,
    dispatchMode: normalizeDispatchModeToApi(body.dispatchMode),
  };
  const res = await apiFetch<Record<string, unknown>>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data || typeof res.data !== 'object') {
    throwTemplateApiError(res.success ? { message: 'Invalid create template response' } : res, 'Failed to create template');
  }
  const parsed = RawWhatsappTemplateRowSchema.safeParse(res.data);
  if (!parsed.success) throw new ApiResponseError('Invalid create template response payload.');
  return parsed.data;
}

export async function updateAdminWhatsappTemplate(
  id: string,
  body: {
    title: string;
    category: string;
    icon?: string;
    triggerEvent?: string;
    body: string;
    dispatchMode?: string;
  },
  idempotencyKey?: string,
) {
  const payload = {
    ...body,
    ...(body.dispatchMode ? { dispatchMode: normalizeDispatchModeToApi(body.dispatchMode) } : {}),
  };
  const res = await apiFetch<Record<string, unknown>>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data || typeof res.data !== 'object') {
    throwTemplateApiError(res.success ? { message: 'Invalid update template response' } : res, 'Failed to update template');
  }
  const parsed = RawWhatsappTemplateRowSchema.safeParse(res.data);
  if (!parsed.success) throw new ApiResponseError('Invalid update template response payload.');
  return parsed.data;
}

const DeleteTemplateResponseSchema = z.object({ id: z.union([z.string(), z.number()]).optional(), deleted: z.boolean().optional() }).passthrough();

export async function deleteAdminWhatsappTemplate(id: string, idempotencyKey?: string) {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  if (!res.success || !res.data || typeof res.data !== 'object') {
    throwTemplateApiError(res.success ? { message: 'Invalid delete template response' } : res, 'Failed to delete template');
  }
  const parsed = DeleteTemplateResponseSchema.safeParse(res.data);
  if (!parsed.success) throw new ApiResponseError('Invalid delete template response payload.');
  return parsed.data;
}
