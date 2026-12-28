import { MANAGER_FINANCE_RENEWALS_API } from '@/app/frontend_manager/manager_finance/finance_renewals/config/manager_finance_renewals.url_config';
import {
  ManagerFinanceRenewalLinkedFineSchema,
  ManagerFinanceRenewalPlanOptionSchema,
  ManagerFinanceRenewalReleaseResultSchema,
  ManagerFinanceRenewalReminderResultSchema,
  ManagerFinanceRenewalResultSchema,
  ManagerFinanceRenewalsExportCsvSchema,
  ManagerFinanceRenewalsListPayloadSchema,
  type ManagerFinanceRenewalLinkedFine,
  type ManagerFinanceRenewalPlanOption,
  type ManagerFinanceRenewalReleaseResult,
  type ManagerFinanceRenewalReminderResult,
  type ManagerFinanceRenewalResult,
  type ManagerFinanceRenewalsExportCsvResult,
} from '@/app/frontend_manager/manager_finance/finance_renewals/schemas/ManagerFinanceRenewalsApiSchema';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Invalid API response contract for renewals.',
    errorCode: 'INVALID_CONTRACT',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export interface FetchManagerRenewalsParams {
  filter?: string;
  search?: string;
  plan?: string;
  shift?: string;
  due?: 'all' | 'due_only';
  dateFrom?: string;
  dateTo?: string;
  daysAhead?: number;
  page?: number;
  limit?: number;
}

function buildRenewalsQueryString(params?: FetchManagerRenewalsParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.filter) query.set('filter', params.filter);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.plan?.trim()) query.set('plan', params.plan.trim());
  if (params.shift?.trim()) query.set('shift', params.shift.trim());
  if (params.due && params.due !== 'all') query.set('due', params.due);
  if (params.dateFrom?.trim()) query.set('dateFrom', params.dateFrom.trim());
  if (params.dateTo?.trim()) query.set('dateTo', params.dateTo.trim());
  if (typeof params.daysAhead === 'number') query.set('daysAhead', String(params.daysAhead));
  if (typeof params.page === 'number') query.set('page', String(params.page));
  if (typeof params.limit === 'number') query.set('limit', String(params.limit));
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerRenewals(
  params?: FetchManagerRenewalsParams,
): Promise<ApiResponse<RenewalListRecord[]>> {
  const qs = buildRenewalsQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_RENEWALS_API.LIST}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalsListPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<RenewalListRecord[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function renewManagerStudentSubscription(
  id: string,
  body: { planId?: string; manualMode?: boolean; durationDays?: number; amountPaidMinor: number; discountMinor?: number; couponCode?: string; paymentMode: string; remark?: string; fineIds?: string[] },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceRenewalResult>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.RENEW(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalResultSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceRenewalResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function sendManagerRenewalReminder(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceRenewalReminderResult>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.SEND_REMINDER(id), {
    method: 'POST',
    idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalReminderResultSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceRenewalReminderResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function releaseManagerRenewalSeat(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceRenewalReleaseResult>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.RELEASE_SEAT(id), {
    method: 'POST',
    idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalReleaseResultSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceRenewalReleaseResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function autoReleaseManagerRenewalSeats(
  idempotencyKey: string,
): Promise<ApiResponse<ManagerFinanceRenewalReleaseResult>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.AUTO_RELEASE_SEATS, {
    method: 'POST',
    idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalReleaseResultSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceRenewalReleaseResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function exportManagerRenewalsReport(
  params?: FetchManagerRenewalsParams,
): Promise<ApiResponse<ManagerFinanceRenewalsExportCsvResult>> {
  const qs = buildRenewalsQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_RENEWALS_API.EXPORT_CSV}${qs}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalsExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerFinanceRenewalsExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export interface ManagerRenewalsCsvImportResult {
  processedCount: number;
  renewedCount: number;
  skippedCount: number;
  errors: Array<{ row: number; smartId: string; reason: string }>;
}

export async function importManagerRenewalsCsv(
  file: File,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerRenewalsCsvImportResult>> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiFetch<ManagerRenewalsCsvImportResult>(MANAGER_FINANCE_RENEWALS_API.IMPORT_CSV, {
    method: 'POST',
    idempotencyKey,
    body: formData,
  });
  if (!res.success) return res;
  return res;
}

export interface ManagerRenewalsBulkNotifyResult {
  channel: 'SMS' | 'EMAIL';
  queuedCount: number;
  skippedCount: number;
  skipped: Array<{ memberId: string; name: string; reason: string }>;
  deliveryMode: 'queued_outbox' | 'provider_configured_queued';
  notificationIds: string[];
}

export async function dispatchManagerRenewalsBulkNotify(
  body: { channel: 'SMS' | 'EMAIL'; memberIds: string[]; subject?: string; message?: string },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerRenewalsBulkNotifyResult>> {
  return apiFetch<ManagerRenewalsBulkNotifyResult>(MANAGER_FINANCE_RENEWALS_API.BULK_NOTIFY, { method: 'POST', idempotencyKey, body: JSON.stringify(body) });
}

export async function fetchManagerRenewalLinkedFine(
  fineId: string,
): Promise<ApiResponse<ManagerFinanceRenewalLinkedFine>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.LINKED_FINE(fineId), { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalLinkedFineSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerFinanceRenewalLinkedFine>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerRenewalPlans(): Promise<ApiResponse<ManagerFinanceRenewalPlanOption[]>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.PLANS, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerFinanceRenewalPlanOptionSchema.array().safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerFinanceRenewalPlanOption[]>(res.requestId);
  return { ...res, data: parsed.data };
}
