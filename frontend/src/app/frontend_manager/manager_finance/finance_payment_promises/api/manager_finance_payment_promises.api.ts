import { MANAGER_FINANCE_PAYMENT_PROMISES_API } from '@/app/frontend_manager/manager_finance/finance_payment_promises/config/manager_finance_payment_promises.url_config';
import {
  ManagerFinancePaymentPromiseCandidatesSchema,
  ManagerFinancePaymentPromiseItemSchema,
  ManagerFinancePaymentPromisesExportCsvSchema,
  ManagerFinancePaymentPromisesListSchema,
  type ManagerFinancePaymentPromisesExportCsvResult,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/schemas/ManagerFinancePaymentPromisesApiSchema';
import type {
  ManagerFinancePaymentPromiseCandidate,
  ManagerFinancePaymentPromisesPaymentPromiseSample,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from payment promises service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerPaymentPromisesParams {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

function buildQueryString(params?: FetchManagerPaymentPromisesParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerPaymentPromises(
  params?: FetchManagerPaymentPromisesParams,
): Promise<ApiResponse<ManagerFinancePaymentPromisesPaymentPromiseSample[]>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_PAYMENT_PROMISES_API.LIST}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinancePaymentPromisesListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinancePaymentPromisesPaymentPromiseSample[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerPaymentPromiseMembers(
  search?: string,
): Promise<ApiResponse<ManagerFinancePaymentPromiseCandidate[]>> {
  const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_PAYMENT_PROMISES_API.MEMBERS}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinancePaymentPromiseCandidatesSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinancePaymentPromiseCandidate[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function createManagerPaymentPromise(
  body: { memberId: string; promisedAmountMinor: number; expectedDate: string; notes?: string },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinancePaymentPromisesPaymentPromiseSample>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_PAYMENT_PROMISES_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinancePaymentPromiseItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinancePaymentPromisesPaymentPromiseSample>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function updateManagerPaymentPromise(
  id: string,
  body: { expectedDate?: string; promisedAmountMinor?: number; notes?: string },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinancePaymentPromisesPaymentPromiseSample>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_PAYMENT_PROMISES_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinancePaymentPromiseItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinancePaymentPromisesPaymentPromiseSample>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function markManagerPaymentPromisePaid(
  id: string,
  idempotencyKey: string,
  body: { mode?: 'CASH' | 'UPI' | 'CARD' | 'BANK'; txnId?: string } = {},
): Promise<ApiResponse<ManagerFinancePaymentPromisesPaymentPromiseSample>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_PAYMENT_PROMISES_API.MARK_PAID(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinancePaymentPromiseItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinancePaymentPromisesPaymentPromiseSample>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerPaymentPromisesReport(
  params?: FetchManagerPaymentPromisesParams,
): Promise<ApiResponse<ManagerFinancePaymentPromisesExportCsvResult>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_PAYMENT_PROMISES_API.EXPORT_CSV}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinancePaymentPromisesExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinancePaymentPromisesExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
