import { MANAGER_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/config/manager_finance_auto_suspend.url_config';
import {
  ManagerFinanceAutoSuspendExportCsvSchema,
  ManagerFinanceAutoSuspendItemSchema,
  ManagerFinanceAutoSuspendKioskCheckSchema,
  ManagerFinanceAutoSuspendListSchema,
  type ManagerFinanceAutoSuspendExportCsvResult,
  type ManagerFinanceAutoSuspendKioskCheckResult,
  type ManagerFinanceAutoSuspendPayload,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/schemas/ManagerFinanceAutoSuspendApiSchema';
import type { ManagerFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { apiFetch, createIdempotencyKey, type ApiFailure, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from auto-suspend service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerAutoSuspendParams {
  status?: string;
  search?: string;
}

function buildQueryString(params?: FetchManagerAutoSuspendParams): string {
  const query = new URLSearchParams({ limit: '100' });
  if (params?.status) query.set('status', params.status);
  if (params?.search?.trim()) query.set('search', params.search.trim());
  return `?${query.toString()}`;
}

export async function fetchManagerAutoSuspendList(
  params?: FetchManagerAutoSuspendParams,
): Promise<ApiResponse<ManagerFinanceAutoSuspendPayload>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_AUTO_SUSPEND_API.LIST}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceAutoSuspendListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceAutoSuspendPayload>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function suspendManagerAutoSuspendStudent(
  studentId: string,
  idempotencyKey: string,
  reason?: string,
): Promise<ApiResponse<ManagerFinanceAutoSuspendSuspendedStudent>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_AUTO_SUSPEND_API.SUSPEND(studentId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({ reason }),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceAutoSuspendItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceAutoSuspendSuspendedStudent>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function reinstateManagerAutoSuspendStudent(
  studentId: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceAutoSuspendSuspendedStudent>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_AUTO_SUSPEND_API.REINSTATE(studentId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({}),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceAutoSuspendItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceAutoSuspendSuspendedStudent>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerAutoSuspendReport(
  params?: FetchManagerAutoSuspendParams,
): Promise<ApiResponse<ManagerFinanceAutoSuspendExportCsvResult>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_AUTO_SUSPEND_API.EXPORT_CSV}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceAutoSuspendExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceAutoSuspendExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function checkManagerAutoSuspendKioskAccess(
  memberId: string,
  idempotencyKey?: string,
): Promise<ApiResponse<ManagerFinanceAutoSuspendKioskCheckResult>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_AUTO_SUSPEND_API.KIOSK_CHECK, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ memberId }),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceAutoSuspendKioskCheckSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceAutoSuspendKioskCheckResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
