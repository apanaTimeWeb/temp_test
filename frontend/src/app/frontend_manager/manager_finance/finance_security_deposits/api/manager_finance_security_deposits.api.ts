import { MANAGER_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_manager/manager_finance/finance_security_deposits/config/manager_finance_security_deposits.url_config';
import {
  ManagerFinanceSecurityDepositItemSchema,
  ManagerFinanceSecurityDepositMemberOptionsSchema,
  ManagerFinanceSecurityDepositsExportCsvSchema,
  ManagerFinanceSecurityDepositsListSchema,
  type ManagerFinanceSecurityDepositMemberOption,
  type ManagerFinanceSecurityDepositsExportCsvResult,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/schemas/ManagerFinanceSecurityDepositsApiSchema';
import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from security deposits service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerSecurityDepositsParams {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface RefundManagerSecurityDepositExtras {
  referenceId?: string;
  deductionAmountMinor?: number;
  deductionReason?: string;
}

function buildQueryString(params?: FetchManagerSecurityDepositsParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerSecurityDeposits(
  params?: FetchManagerSecurityDepositsParams,
): Promise<ApiResponse<ManagerFinanceSecurityDepositsSampleDeposit[]>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_SECURITY_DEPOSITS_API.LIST}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSecurityDepositsListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceSecurityDepositsSampleDeposit[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function refundManagerSecurityDeposit(
  id: string,
  paymentMode: string,
  idempotencyKey: string,
  reason?: string,
  extras?: RefundManagerSecurityDepositExtras,
): Promise<ApiResponse<ManagerFinanceSecurityDepositsSampleDeposit>> {
  const body: Record<string, unknown> = { mode: paymentMode };
  if (reason?.trim()) body.reason = reason.trim();
  if (extras?.referenceId?.trim()) body.referenceId = extras.referenceId.trim();
  if (extras?.deductionAmountMinor !== undefined && extras.deductionAmountMinor > 0) {
    body.deductionAmountMinor = extras.deductionAmountMinor;
    if (extras.deductionReason?.trim()) body.deductionReason = extras.deductionReason.trim();
  }
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SECURITY_DEPOSITS_API.REFUND(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSecurityDepositItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceSecurityDepositsSampleDeposit>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function deductManagerSecurityDeposit(
  id: string,
  deductionAmountMinor: number,
  reason: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceSecurityDepositsSampleDeposit>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SECURITY_DEPOSITS_API.DEDUCT(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({ deductionAmountMinor, reason }),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSecurityDepositItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceSecurityDepositsSampleDeposit>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerSecurityDepositsReport(
  params?: FetchManagerSecurityDepositsParams,
): Promise<ApiResponse<ManagerFinanceSecurityDepositsExportCsvResult>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_SECURITY_DEPOSITS_API.EXPORT_CSV}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSecurityDepositsExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceSecurityDepositsExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerSecurityDepositMembers(
  search?: string,
): Promise<ApiResponse<ManagerFinanceSecurityDepositMemberOption[]>> {
  const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_SECURITY_DEPOSITS_API.MEMBERS}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSecurityDepositMemberOptionsSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceSecurityDepositMemberOption[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export interface CreateManagerSecurityDepositPayload {
  memberId: string;
  depositAmountMinor: number;
  mode: string;
  seatCode?: string;
  collectedDate?: string;
}

export async function createManagerSecurityDeposit(
  payload: CreateManagerSecurityDepositPayload,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceSecurityDepositsSampleDeposit>> {
  const body: Record<string, unknown> = {
    memberId: payload.memberId,
    depositAmountMinor: payload.depositAmountMinor,
    mode: payload.mode,
  };
  if (payload.seatCode?.trim()) body.seatCode = payload.seatCode.trim();
  if (payload.collectedDate?.trim()) body.collectedDate = payload.collectedDate.trim();
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SECURITY_DEPOSITS_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSecurityDepositItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceSecurityDepositsSampleDeposit>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
