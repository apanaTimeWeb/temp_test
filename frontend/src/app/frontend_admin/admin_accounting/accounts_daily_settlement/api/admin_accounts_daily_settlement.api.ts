// api/admin_accounts_daily_settlement.api.ts
import { ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/config/admin_accounts_daily_settlement.url_config';
import {
  DailySettlementKpiSummarySchema,
  DailySettlementRecordSchema,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/schemas/AdminAccountsDailySettlementSchemas';
import type {
  ApproveSettlementPayload,
  CreateDailySettlementPayload,
  DailySettlementFilterParams,
  DailySettlementKpiFilterParams,
  DailySettlementKpiSummary,
  DailySettlementRecord,
  FlagDiscrepancyPayload,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  normalizeSettlementEnvelope,
  normalizeSettlementKpiEnvelope,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementNormalizers';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';
import { z } from 'zod';

const DailySettlementListResponseSchema = z.array(DailySettlementRecordSchema);

function buildQueryString(params?: DailySettlementFilterParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.branchId && params.branchId !== 'ALL') query.set('branchId', params.branchId);
  if (params.status && params.status !== 'ALL') query.set('status', params.status);
  if (params.startDate) query.set('startDate', params.startDate);
  if (params.endDate) query.set('endDate', params.endDate);
  if (params.search) query.set('search', params.search);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

/** Fetches daily settlements list filtered by branch, status, date or search query. */
export async function fetchDailySettlements(params?: DailySettlementFilterParams): Promise<DailySettlementRecord[]> {
  const fetchOne = async (page: number) => {
    const payload = await apiFetch<unknown>(`${ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.list}${buildQueryString({ ...params, page, limit: params?.limit ?? 100 })}`);
    const meta = payload && typeof payload === 'object' && 'meta' in payload ? (payload as { meta?: { total?: number; totalPages?: number } }).meta : undefined;
    return { items: parseApiResponseData(normalizeSettlementEnvelope(payload, true), DailySettlementListResponseSchema), meta };
  };
  if (params?.page && params.page > 0) return (await fetchOne(params.page)).items;
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const limit = params?.limit ?? 100;
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) {
    for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  }
  return Array.from(byId.values());
}

/** Fetches a single daily settlement record by ID. */
export async function fetchDailySettlementById(id: string): Promise<DailySettlementRecord> {
  const payload = await apiFetch<unknown>(ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.detail(id));
  return parseApiResponseData(normalizeSettlementEnvelope(payload, false), DailySettlementRecordSchema);
}

export const fetchDailySettlementDetail = fetchDailySettlementById;

/** Fetches aggregated KPI summary for daily settlements scoped by optional branchId, date range, and search. */
export async function fetchDailySettlementKpis(params?: string | DailySettlementKpiFilterParams): Promise<DailySettlementKpiSummary> {
  const filters: DailySettlementKpiFilterParams = typeof params === 'string' ? { branchId: params } : (params ?? {});
  const qs = buildQueryString(filters);
  const payload = await apiFetch<unknown>(`${ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.kpis}${qs}`);
  return parseApiResponseData(normalizeSettlementKpiEnvelope(payload), DailySettlementKpiSummarySchema);
}

/** Approves a manager cash handover with verified cash amount. */
export async function approveDailySettlement(
  payload: ApproveSettlementPayload,
  idempotencyKey?: string,
): Promise<DailySettlementRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const response = await apiFetch<unknown>(ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.approve(payload.settlementId), {
    method: 'PATCH',
    idempotencyKey: resolvedKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': resolvedKey },
    body: JSON.stringify({ verifiedCashAmount: payload.verifiedCashAmount, adminNotes: payload.adminNotes }),
  });
  return parseApiResponseData(normalizeSettlementEnvelope(response, false), DailySettlementRecordSchema);
}

/** Submits a new daily cash settlement record via POST /api/v1/admin/accounts/daily-settlements. */
export async function createDailySettlement(
  payload: CreateDailySettlementPayload,
  idempotencyKey?: string,
): Promise<DailySettlementRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const response = await apiFetch<unknown>(ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.list, {
    method: 'POST',
    idempotencyKey: resolvedKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': resolvedKey },
    body: JSON.stringify(payload),
  });
  return parseApiResponseData(normalizeSettlementEnvelope(response, false), DailySettlementRecordSchema);
}

/** Flags a discrepancy on a manager handover requiring audit/reconciliation. */
export async function flagSettlementDiscrepancy(
  payload: FlagDiscrepancyPayload,
  idempotencyKey?: string,
): Promise<DailySettlementRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const response = await apiFetch<unknown>(ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.flagDiscrepancy(payload.settlementId), {
    method: 'PATCH',
    idempotencyKey: resolvedKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': resolvedKey },
    body: JSON.stringify({
      discrepancyReason: payload.discrepancyReason,
      resolutionAction: payload.resolutionAction,
      adminNotes: payload.adminNotes,
    }),
  });
  return parseApiResponseData(normalizeSettlementEnvelope(response, false), DailySettlementRecordSchema);
}
