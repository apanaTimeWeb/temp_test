// RESPONSIBILITY: API client for manager accounts_seat_gap_report with Zod validation and normalized errors.
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/config/manager_accounts_seat_gap_report.url_config';
import {
  MANAGER_SEAT_GAP_ERROR_CODES,
  MANAGER_SEAT_GAP_HTTP_STATUS,
  MANAGER_SEAT_GAP_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import {
  ManagerSeatGapEnquiriesListSchema,
  ManagerSeatGapExportCsvSchema,
  ManagerSeatGapReportListSchema,
  ManagerSeatGapStatusUpdateSchema,
  type ManagerSeatGapExportCsvResult,
  type ManagerSeatGapStatusUpdateResult,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/schemas/ManagerAccountsSeatGapReportApiSchema';
import type {
  GapRow,
  ManagerSeatGapQueryParams,
  ManagerSeatGapStatus,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { ApiResponseError, apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

function buildFailure<T>(errorCode: string, statusCode: number, requestId: string, message = ''): ApiResponse<T> {
  const failure: ApiFailure = { success: false, data: null, message, errorCode, statusCode, requestId };
  return failure;
}

function normalizeThrownError<T>(error: unknown): ApiResponse<T> {
  if (error instanceof ApiResponseError) {
    return buildFailure<T>(
      error.errorCode ?? MANAGER_SEAT_GAP_ERROR_CODES.REQUEST_FAILED,
      error.statusCode ?? 0,
      error.requestId ?? '',
      error.message || '',
    );
  }
  const isAbort = error instanceof Error && error.name === 'AbortError';
  return buildFailure<T>(
    isAbort ? MANAGER_SEAT_GAP_ERROR_CODES.TIMEOUT : MANAGER_SEAT_GAP_ERROR_CODES.NETWORK_ERROR,
    0,
    '',
  );
}

function buildQuery(params?: ManagerSeatGapQueryParams): string {
  const search = new URLSearchParams();
  const limit = Math.min(
    MANAGER_SEAT_GAP_LIMITS.MAX_QUERY_LIMIT,
    Math.max(1, params?.limit ?? MANAGER_SEAT_GAP_LIMITS.DEFAULT_QUERY_LIMIT),
  );
  search.set('limit', String(limit));
  if (params?.page && params.page > 0) search.set('page', String(params.page));
  if (params?.branchId) search.set('branchId', params.branchId);
  return search.toString();
}

export async function fetchManagerSeatGapReport(params?: ManagerSeatGapQueryParams): Promise<ApiResponse<GapRow[]>> {
  try {
    const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.LIST}?${buildQuery(params)}`, {
      method: 'GET',
    });
    if (!res.success) return res;
    const parsed = ManagerSeatGapReportListSchema.safeParse(res.data);
    if (!parsed.success) {
      return buildFailure<GapRow[]>(
        MANAGER_SEAT_GAP_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_SEAT_GAP_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<GapRow[]>(error);
  }
}

export async function fetchManagerSeatGapEnquiries(
  params?: ManagerSeatGapQueryParams,
): Promise<ApiResponse<MatchingLead[]>> {
  try {
    const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.ENQUIRIES}?${buildQuery(params)}`, {
      method: 'GET',
    });
    if (!res.success) return res;
    const parsed = ManagerSeatGapEnquiriesListSchema.safeParse(res.data);
    if (!parsed.success) {
      return buildFailure<MatchingLead[]>(
        MANAGER_SEAT_GAP_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_SEAT_GAP_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<MatchingLead[]>(error);
  }
}

export async function updateManagerSeatGapStatus(
  id: string,
  status: ManagerSeatGapStatus,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerSeatGapStatusUpdateResult>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.UPDATE_STATUS(id), {
      method: 'PATCH',
      idempotencyKey,
      body: JSON.stringify({ status }),
    });
    if (!res.success) return res;
    const parsed = ManagerSeatGapStatusUpdateSchema.safeParse(res.data ?? { id, status });
    if (!parsed.success) {
      return buildFailure<ManagerSeatGapStatusUpdateResult>(
        MANAGER_SEAT_GAP_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_SEAT_GAP_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerSeatGapStatusUpdateResult>(error);
  }
}

export async function exportManagerSeatGapReport(
  params?: ManagerSeatGapQueryParams,
): Promise<ApiResponse<ManagerSeatGapExportCsvResult>> {
  try {
    const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.EXPORT_CSV}?${buildQuery(params)}`, {
      method: 'GET',
    });
    if (!res.success) return res;
    const parsed = ManagerSeatGapExportCsvSchema.safeParse(res.data);
    if (!parsed.success) {
      return buildFailure<ManagerSeatGapExportCsvResult>(
        MANAGER_SEAT_GAP_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
        MANAGER_SEAT_GAP_HTTP_STATUS.BAD_GATEWAY,
        res.requestId,
      );
    }
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerSeatGapExportCsvResult>(error);
  }
}
