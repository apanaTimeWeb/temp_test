// api/admin_accounts_daily_settlement.api.ts
import { ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/config/admin_accounts_daily_settlement.url_config';
import {
DailySettlementKpiSummarySchema,
DailySettlementRecordSchema,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/schemas/AdminAccountsDailySettlementSchemas';
import type {
ApproveSettlementPayload,
DailySettlementFilterParams,
DailySettlementKpiSummary,
DailySettlementRecord,
FlagDiscrepancyPayload,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';
import { z } from 'zod';

const DailySettlementListResponseSchema = z.array(DailySettlementRecordSchema);

function parseStrictInt(value: unknown): unknown {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    if (Number.isSafeInteger(parsed)) return parsed;
  }
  return value;
}

function normalizeSettlementItem(item: unknown): unknown {
  if (!item || typeof item !== 'object') return item;
  const r = item as Record<string, unknown>;
  return {
    ...r,
    date: r.date ?? r.settlementDate ?? '',
    branchName: typeof r.branchName === 'string' ? r.branchName.trim() : '',
    managerName: typeof r.managerName === 'string' ? r.managerName.trim() : '',
    openingCash: parseStrictInt(r.openingCash ?? r.openingCashMinor),
    cashCollected: parseStrictInt(r.cashCollected ?? r.cashCollectedMinor),
    upiCollected: parseStrictInt(r.upiCollected ?? r.upiCollectedMinor),
    expensesPaid: parseStrictInt(r.expensesPaid ?? r.expensesPaidMinor),
    expectedClosingCash: parseStrictInt(r.expectedClosingCash ?? r.expectedClosingCashMinor),
    actualHandoverCash: parseStrictInt(r.actualHandoverCash ?? r.actualHandoverCashMinor),
    difference: parseStrictInt(r.difference ?? r.differenceMinor),
  };
}

function normalizeSettlementEnvelope(rawPayload: unknown, isList: boolean): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (isList && Array.isArray(env.data)) {
    return { ...env, data: env.data.map(normalizeSettlementItem) };
  }
  if (!isList && env.data && typeof env.data === 'object') {
    return { ...env, data: normalizeSettlementItem(env.data) };
  }
  return rawPayload;
}

function normalizeSettlementKpiEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (!env.data || typeof env.data !== 'object') return rawPayload;
  const k = env.data as Record<string, unknown>;
  return {
    ...env,
    data: {
      expectedCashToday: parseStrictInt(k.expectedCashToday ?? k.expectedCashMinor ?? k.expectedClosingCashMinor),
      clearedCashToday: parseStrictInt(k.clearedCashToday ?? k.clearedCashMinor ?? k.approvedCashMinor),
      pendingHandoverAmount: parseStrictInt(k.pendingHandoverAmount ?? k.pendingHandoverMinor ?? k.pendingAmountMinor),
      discrepancyShortageAmount: parseStrictInt(k.discrepancyShortageAmount ?? k.discrepancyShortageMinor ?? k.shortageAmountMinor),
      totalPendingCount: parseStrictInt(k.totalPendingCount ?? k.pendingCount),
      totalFlaggedCount: parseStrictInt(k.totalFlaggedCount ?? k.flaggedCount),
    },
  };
}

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

/** Fetches daily settlements list filtered by branch, status, date or search query */
export async function fetchDailySettlements(params?: DailySettlementFilterParams): Promise<DailySettlementRecord[]> {
  const url = `${ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.list}${buildQueryString(params)}`;
  const payload = await apiFetch<unknown>(url);
  return parseApiResponseData(normalizeSettlementEnvelope(payload, true), DailySettlementListResponseSchema);
}

/** Fetches a single daily settlement record by ID */
export async function fetchDailySettlementById(id: string): Promise<DailySettlementRecord> {
  const payload = await apiFetch<unknown>(ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.detail(id));
  return parseApiResponseData(normalizeSettlementEnvelope(payload, false), DailySettlementRecordSchema);
}

export const fetchDailySettlementDetail = fetchDailySettlementById;

/** Fetches aggregated KPI summary for daily settlements scoped to an optional branchId */
export async function fetchDailySettlementKpis(branchId?: string): Promise<DailySettlementKpiSummary> {
  const qs = branchId && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const payload = await apiFetch<unknown>(`${ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.kpis}${qs}`);
  return parseApiResponseData(normalizeSettlementKpiEnvelope(payload), DailySettlementKpiSummarySchema);
}

/** Approves a manager cash handover with verified cash amount */
export async function approveDailySettlement(
  payload: ApproveSettlementPayload,
  idempotencyKey?: string,
): Promise<DailySettlementRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const response = await apiFetch<unknown>(ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.approve(payload.settlementId), {
    method: 'PATCH',
    idempotencyKey: resolvedKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': resolvedKey,
    },
    body: JSON.stringify({
      verifiedCashAmount: payload.verifiedCashAmount,
      adminNotes: payload.adminNotes,
    }),
  });
  return parseApiResponseData(normalizeSettlementEnvelope(response, false), DailySettlementRecordSchema);
}

/** Flags a discrepancy on a manager handover requiring audit/reconciliation */
export async function flagSettlementDiscrepancy(
  payload: FlagDiscrepancyPayload,
  idempotencyKey?: string,
): Promise<DailySettlementRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const response = await apiFetch<unknown>(ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.flagDiscrepancy(payload.settlementId), {
    method: 'PATCH',
    idempotencyKey: resolvedKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': resolvedKey,
    },
    body: JSON.stringify({
      discrepancyReason: payload.discrepancyReason,
      resolutionAction: payload.resolutionAction,
      adminNotes: payload.adminNotes,
    }),
  });
  return parseApiResponseData(normalizeSettlementEnvelope(response, false), DailySettlementRecordSchema);
}

