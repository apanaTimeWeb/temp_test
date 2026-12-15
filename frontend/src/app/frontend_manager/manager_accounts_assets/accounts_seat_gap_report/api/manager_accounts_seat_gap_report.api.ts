import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/config/manager_accounts_seat_gap_report.url_config';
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
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from seat gap report service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export async function fetchManagerSeatGapReport(): Promise<ApiResponse<GapRow[]>> {
  const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.LIST}?limit=100`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerSeatGapReportListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<GapRow[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerSeatGapEnquiries(): Promise<ApiResponse<MatchingLead[]>> {
  const res = await apiFetch<unknown>(`${MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.ENQUIRIES}?limit=100`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerSeatGapEnquiriesListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<MatchingLead[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function updateManagerSeatGapStatus(
  id: string,
  status: 'vacant' | 'maintenance',
  idempotencyKey: string,
): Promise<ApiResponse<ManagerSeatGapStatusUpdateResult>> {
  const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
  if (!res.success) return res;
  const parsed = ManagerSeatGapStatusUpdateSchema.safeParse(res.data ?? { id, status });
  if (!parsed.success) {
    return invalidContractResponse<ManagerSeatGapStatusUpdateResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerSeatGapReport(): Promise<ApiResponse<ManagerSeatGapExportCsvResult>> {
  const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.EXPORT_CSV, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerSeatGapExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerSeatGapExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
