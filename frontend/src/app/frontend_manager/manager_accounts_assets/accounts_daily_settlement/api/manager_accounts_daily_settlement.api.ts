import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/config/manager_accounts_daily_settlement.url_config';
import {
  ManagerDailySettlementExportCsvSchema,
  ManagerDailySettlementItemSchema,
  ManagerDailySettlementKpisSchema,
  ManagerDailySettlementsListSchema,
  type ManagerDailySettlementExportCsvResult,
  type ManagerDailySettlementKpis,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from daily settlement service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export async function fetchManagerDailySettlements(date: string): Promise<ApiResponse<Entry[]>> {
  const qs = date.trim() ? `?date=${encodeURIComponent(date)}` : '';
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
}

export async function fetchManagerDailySettlementKpis(
  date: string,
): Promise<ApiResponse<ManagerDailySettlementKpis>> {
  const qs = date.trim() ? `?date=${encodeURIComponent(date)}` : '';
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
}

export async function settleManagerDailyShift(
  shift: string,
  body: {
    branchId?: string;
    settlementDate: string;
    actualHandoverCashMinor: number;
    openingCashMinor?: number;
    managerName?: string;
    managerNotes?: string;
  },
  idempotencyKey: string,
): Promise<ApiResponse<Entry>> {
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
}

export async function exportManagerDailySettlementsReport(
  date: string,
): Promise<ApiResponse<ManagerDailySettlementExportCsvResult>> {
  const qs = date.trim() ? `?date=${encodeURIComponent(date)}` : '';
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
}
