// RESPONSIBILITY: Typed API client for manager WhatsApp templates with Zod validation.

import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/config/manager_communication_whatsapp_templates.url_config';
import {
  MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS,
  MANAGER_WHATSAPP_TEMPLATES_LIMITS,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import {
  ManagerWhatsappTemplateItemSchema,
  ManagerWhatsappTemplatePreviewSchema,
  ManagerWhatsappTemplatesListSchema,
  ManagerWhatsappTemplateTestResponseSchema,
  type ManagerWhatsappTemplatePreviewResult,
  type ManagerWhatsappTemplateTestResult,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/schemas/ManagerCommunicationWhatsappTemplatesApiSchema';
import type { Template } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'INVALID_RESPONSE_SCHEMA',
    error: 'INVALID_RESPONSE_SCHEMA',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerWhatsappTemplatesParams {
  category?: string;
  search?: string;
}

export async function fetchManagerWhatsappTemplates(
  params?: FetchManagerWhatsappTemplatesParams,
): Promise<ApiResponse<Template[]>> {
  const query = new URLSearchParams({ limit: String(MANAGER_WHATSAPP_TEMPLATES_LIMITS.LIST_LIMIT_MAX) });
  if (params?.category?.trim()) query.set('category', params.category.trim());
  if (params?.search?.trim()) query.set('search', params.search.trim());
  const url = `${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?${query.toString()}`;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerWhatsappTemplatesListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<Template[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerWhatsappTemplatePreview(
  id: string,
): Promise<ApiResponse<ManagerWhatsappTemplatePreviewResult>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.PREVIEW(id), {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerWhatsappTemplatePreviewSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerWhatsappTemplatePreviewResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function updateManagerWhatsappTemplate(
  id: string,
  body: { body: string; title?: string; dispatchMode?: 'AUTO_API_SINGLE' | 'MANUAL_FREE_WEB'; expectedRevision: number },
  idempotencyKey: string,
): Promise<ApiResponse<Template>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerWhatsappTemplateItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<Template>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function resetManagerWhatsappTemplateDefault(
  id: string,
  expectedRevision: number,
  idempotencyKey: string,
): Promise<ApiResponse<Template>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.RESET_DEFAULT(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({ expectedRevision }),
  });
  if (!res.success) return res;
  const parsed = ManagerWhatsappTemplateItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<Template>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function sendTestManagerWhatsappTemplate(
  id: string,
  body: { phone: string; branchId?: string },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerWhatsappTemplateTestResult>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.TEST(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerWhatsappTemplateTestResponseSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerWhatsappTemplateTestResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
