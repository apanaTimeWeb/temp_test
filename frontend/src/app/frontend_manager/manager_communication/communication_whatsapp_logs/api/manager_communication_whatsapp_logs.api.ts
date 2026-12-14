import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/config/manager_communication_whatsapp_logs.url_config';
import {
  ManagerWhatsappLogItemSchema,
  ManagerWhatsappLogsExportCsvSchema,
  ManagerWhatsappLogsListSchema,
  type ManagerWhatsappLogsExportCsvResult,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/schemas/ManagerCommunicationWhatsappLogsApiSchema';
import type { WaLog } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from WhatsApp logs service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerWhatsappLogsParams {
  status?: string;
  search?: string;
}

function buildQueryString(params?: FetchManagerWhatsappLogsParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.search?.trim()) query.set('search', params.search.trim());
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerWhatsappLogs(
  params?: FetchManagerWhatsappLogsParams,
): Promise<ApiResponse<WaLog[]>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerWhatsappLogsListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<WaLog[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function resendManagerWhatsappLog(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<WaLog>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.RESEND(id), {
    method: 'POST',
    idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerWhatsappLogItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<WaLog>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerWhatsappLogsReport(
  params?: FetchManagerWhatsappLogsParams,
): Promise<ApiResponse<ManagerWhatsappLogsExportCsvResult>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.EXPORT_CSV}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerWhatsappLogsExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerWhatsappLogsExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
