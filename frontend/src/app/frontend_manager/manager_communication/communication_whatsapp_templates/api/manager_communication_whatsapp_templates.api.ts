import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/config/manager_communication_whatsapp_templates.url_config';
import {
  ManagerWhatsappTemplatePreviewSchema,
  ManagerWhatsappTemplatesListSchema,
  type ManagerWhatsappTemplatePreviewResult,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/schemas/ManagerCommunicationWhatsappTemplatesApiSchema';
import type { Template } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from WhatsApp templates service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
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
  const query = new URLSearchParams();
  if (params?.category) query.set('category', params.category);
  if (params?.search?.trim()) query.set('search', params.search.trim());
  const qs = query.toString();
  const url = qs
    ? `${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}?${qs}`
    : MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST;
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
