import { MANAGER_FINANCE_TRUST_SCORES_API } from '@/app/frontend_manager/manager_finance/finance_trust_scores/config/manager_finance_trust_scores.url_config';
import {
  ManagerFinanceTrustScoreItemSchema,
  ManagerFinanceTrustScoresExportCsvSchema,
  ManagerFinanceTrustScoresListSchema,
  type ManagerFinanceTrustScoresExportCsvResult,
} from '@/app/frontend_manager/manager_finance/finance_trust_scores/schemas/ManagerFinanceTrustScoresApiSchema';
import type { TrustScoreStudentRecord } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from trust scores service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerTrustScoresParams {
  badge?: string;
  shift?: string;
  search?: string;
  page?: number;
  limit?: number;
}

function buildQueryString(params?: FetchManagerTrustScoresParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.badge) query.set('badge', params.badge);
  if (params.shift?.trim()) query.set('shift', params.shift.trim());
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerTrustScores(
  params?: FetchManagerTrustScoresParams,
): Promise<ApiResponse<TrustScoreStudentRecord[]>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_TRUST_SCORES_API.LIST}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceTrustScoresListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<TrustScoreStudentRecord[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerTrustScoreById(
  smartId: string,
): Promise<ApiResponse<TrustScoreStudentRecord>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_TRUST_SCORES_API.STUDENT(smartId), {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceTrustScoreItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<TrustScoreStudentRecord>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerTrustScoresReport(
  params?: FetchManagerTrustScoresParams,
): Promise<ApiResponse<ManagerFinanceTrustScoresExportCsvResult>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_TRUST_SCORES_API.EXPORT_CSV}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceTrustScoresExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceTrustScoresExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
