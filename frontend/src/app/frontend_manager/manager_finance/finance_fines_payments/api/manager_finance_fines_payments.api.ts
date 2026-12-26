import { MANAGER_FINANCE_FINES_PAYMENTS_API } from '@/app/frontend_manager/manager_finance/finance_fines_payments/config/manager_finance_fines_payments.url_config';
import {
  ManagerFinanceFineDomainSchema,
  ManagerFinanceFinesExportCsvSchema,
  ManagerFinanceFinesPaymentsListSchema,
  type ManagerFinanceFineDomainRecord,
  type ManagerFinanceFinesExportCsvResult,
  type ManagerFinanceFinesPaymentsPayload,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/schemas/ManagerFinanceFinesPaymentsApiSchema';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from fines & payments service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerFinesPaymentsParams {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
  kind?: 'fines' | 'payments';
}

function buildQueryString(params?: FetchManagerFinesPaymentsParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.kind) query.set('kind', params.kind);
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerFinesPayments(
  params?: FetchManagerFinesPaymentsParams,
): Promise<ApiResponse<ManagerFinanceFinesPaymentsPayload>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_FINES_PAYMENTS_API.LIST}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceFinesPaymentsListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceFinesPaymentsPayload>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function waiveManagerFine(
  id: string,
  body: { waiveAmountMinor?: number; reason: string },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceFineDomainRecord>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_FINES_PAYMENTS_API.WAIVE(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceFineDomainSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceFineDomainRecord>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function collectManagerFine(
  id: string,
  body: { amountPaidMinor: number; paymentMode: string; referenceId?: string },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceFineDomainRecord>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_FINES_PAYMENTS_API.COLLECT(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({
      mode: body.paymentMode,
      amountPaidMinor: body.amountPaidMinor,
      txnId: body.referenceId,
      remark: body.referenceId ? `Ref: ${body.referenceId}` : undefined,
    }),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceFineDomainSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceFineDomainRecord>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerFinesReport(
  params?: FetchManagerFinesPaymentsParams,
): Promise<ApiResponse<ManagerFinanceFinesExportCsvResult>> {
  const qs = buildQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_FINES_PAYMENTS_API.EXPORT_CSV}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceFinesExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceFinesExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export interface ManagerPaymentLedgerItem {
  id: string;
  receiptNumber: string;
  txnId: string | null;
  memberName: string;
  smartId: string | null;
  phone: string | null;
  email: string | null;
  amountMinor: number;
  lateFeeMinor: number;
  currency: string;
  mode: string;
  status: string;
  paymentDate: string;
  receivedBy: string | null;
  remark: string | null;
}

export async function fetchManagerPaymentsLedger(
  params?: FetchManagerFinesPaymentsParams,
): Promise<ApiResponse<ManagerPaymentLedgerItem[]>> {
  const qs = buildQueryString(params);
  return apiFetch<ManagerPaymentLedgerItem[]>(`${MANAGER_FINANCE_FINES_PAYMENTS_API.PAYMENTS_LEDGER}${qs}`, {
    method: 'GET',
  });
}
