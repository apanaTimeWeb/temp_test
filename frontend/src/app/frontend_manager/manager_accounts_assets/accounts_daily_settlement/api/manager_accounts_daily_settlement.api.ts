import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/config/manager_accounts_daily_settlement.url_config';
import {
  SETTLEMENT_ERROR_CODES,
  SETTLEMENT_HTTP_STATUS,
  SETTLEMENT_MAX_QUERY_LIMIT,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import {
  ManagerDailySettlementExportCsvSchema,
  ManagerDailySettlementItemSchema,
  ManagerDailySettlementKpisSchema,
  ManagerDailySettlementShiftsListSchema,
  ManagerDailySettlementsListSchema,
  type ManagerDailySettlementExportCsvResult,
  type ManagerDailySettlementKpis,
  type ManagerDailySettlementShiftOption,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema';
import type {
  Entry,
  ManagerDailySettlementListParams,
  SettleShiftPayload,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { ApiResponseError, apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

function buildQueryString(params: string | ManagerDailySettlementListParams): string {
  const qs = new URLSearchParams();
  if (typeof params === 'string') {
    if (params.trim()) qs.set('date', params.trim());
  } else {
    if (params.date?.trim()) qs.set('date', params.date.trim());
    if (params.allDates) qs.set('allDates', 'true');
    if (params.branchId?.trim()) qs.set('branchId', params.branchId.trim());
    if (params.status) qs.set('status', params.status);
    if (typeof params.page === 'number' && params.page >= 1) qs.set('page', String(Math.floor(params.page)));
    if (typeof params.limit === 'number' && params.limit >= 1) {
      qs.set('limit', String(Math.min(SETTLEMENT_MAX_QUERY_LIMIT, Math.floor(params.limit))));
    }
  }
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: '',
    errorCode: SETTLEMENT_ERROR_CODES.INVALID_RESPONSE_SCHEMA,
    statusCode: SETTLEMENT_HTTP_STATUS.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

function normalizeThrownError<T>(err: unknown): ApiResponse<T> {
  if (err instanceof ApiResponseError) {
    return {
      success: false,
      data: null,
      message: err.message || '',
      errorCode: err.errorCode || SETTLEMENT_ERROR_CODES.UNEXPECTED_ERROR,
      statusCode: err.statusCode ?? SETTLEMENT_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: err.requestId || 'client-error',
      validationErrors: err.validationErrors,
    };
  }
  return {
    success: false,
    data: null,
    message: '',
    errorCode: SETTLEMENT_ERROR_CODES.NETWORK_ERROR,
    statusCode: 0,
    requestId: 'client-network-error',
  };
}

export async function fetchManagerDailySettlements(
  params: string | ManagerDailySettlementListParams,
): Promise<ApiResponse<Entry[]>> {
  try {
    const qs = buildQueryString(params);
    const res = await apiFetch<unknown>(
      `${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.LIST}${qs}`,
      { method: 'GET' },
    );
    if (!res.success) return res;
    const parsed = ManagerDailySettlementsListSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<Entry[]>(res.requestId);
    }
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<Entry[]>(err);
  }
}

export async function fetchManagerDailySettlementKpis(
  params: string | ManagerDailySettlementListParams,
): Promise<ApiResponse<ManagerDailySettlementKpis>> {
  try {
    const qs = buildQueryString(params);
    const res = await apiFetch<unknown>(
      `${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.KPIS}${qs}`,
      { method: 'GET' },
    );
    if (!res.success) return res;
    const parsed = ManagerDailySettlementKpisSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerDailySettlementKpis>(res.requestId);
    }
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerDailySettlementKpis>(err);
  }
}

export async function settleManagerDailyShift(
  shift: string,
  body: SettleShiftPayload,
  idempotencyKey: string,
): Promise<ApiResponse<Entry>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.SETTLE(shift), {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) return res;
    const parsed = ManagerDailySettlementItemSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<Entry>(res.requestId);
    }
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<Entry>(err);
  }
}

export async function fetchManagerDailySettlementShifts(
  branchId?: string,
): Promise<ApiResponse<ManagerDailySettlementShiftOption[]>> {
  try {
    const qs = branchId?.trim() ? `?branchId=${encodeURIComponent(branchId.trim())}` : '';
    const res = await apiFetch<unknown>(
      `${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.SHIFTS}${qs}`,
      { method: 'GET' },
    );
    if (!res.success) return res;
    const parsed = ManagerDailySettlementShiftsListSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerDailySettlementShiftOption[]>(res.requestId);
    }
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerDailySettlementShiftOption[]>(err);
  }
}

export async function exportManagerDailySettlementsReport(
  params: string | ManagerDailySettlementListParams,
): Promise<ApiResponse<ManagerDailySettlementExportCsvResult>> {
  try {
    const qs = buildQueryString(params);
    const res = await apiFetch<unknown>(
      `${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.EXPORT_CSV}${qs}`,
      { method: 'GET' },
    );
    if (!res.success) return res;
    const parsed = ManagerDailySettlementExportCsvSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerDailySettlementExportCsvResult>(res.requestId);
    }
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerDailySettlementExportCsvResult>(err);
  }
}
