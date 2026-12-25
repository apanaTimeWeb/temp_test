// RESPONSIBILITY: Strict BIGINT-safe API envelope normalization for daily settlements and currency-grouped KPIs.
import { normalizeSettlementCurrency } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { ApiResponseError } from '@/lib/apiSchema';

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIGINT = BigInt(Number.MIN_SAFE_INTEGER);

function parseStrictInt(value: unknown, fieldName = 'amount'): unknown {
  if (typeof value === 'number' && Number.isInteger(value)) {
    if (!Number.isSafeInteger(value)) {
      throw new ApiResponseError(`Settlement ${fieldName} exceeds safe integer precision.`, { errorCode: 'SETTLEMENT_INTEGER_OVERFLOW' });
    }
    return value;
  }
  if (typeof value === 'bigint') {
    if (value > MAX_SAFE_BIGINT || value < MIN_SAFE_BIGINT) {
      throw new ApiResponseError(`Settlement ${fieldName} exceeds safe integer precision.`, { errorCode: 'SETTLEMENT_INTEGER_OVERFLOW' });
    }
    return Number(value);
  }
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) {
    const parsedBig = BigInt(value.trim());
    if (parsedBig > MAX_SAFE_BIGINT || parsedBig < MIN_SAFE_BIGINT) {
      throw new ApiResponseError(`Settlement ${fieldName} exceeds safe integer precision.`, { errorCode: 'SETTLEMENT_INTEGER_OVERFLOW' });
    }
    return Number(parsedBig);
  }
  return value;
}

export function normalizeSettlementItem(item: unknown): unknown {
  if (!item || typeof item !== 'object') return item;
  const r = item as Record<string, unknown>;
  return {
    ...r,
    date: r.date ?? r.settlementDate ?? '',
    branchName: typeof r.branchName === 'string' ? r.branchName.trim() : '',
    managerName: typeof r.managerName === 'string' ? r.managerName.trim() : '',
    currency: normalizeSettlementCurrency(typeof r.currency === 'string' ? r.currency : undefined),
    openingCash: parseStrictInt(r.openingCash ?? r.openingCashMinor, 'openingCash'),
    cashCollected: parseStrictInt(r.cashCollected ?? r.cashCollectedMinor, 'cashCollected'),
    upiCollected: parseStrictInt(r.upiCollected ?? r.upiCollectedMinor, 'upiCollected'),
    expensesPaid: parseStrictInt(r.expensesPaid ?? r.expensesPaidMinor, 'expensesPaid'),
    expectedClosingCash: parseStrictInt(r.expectedClosingCash ?? r.expectedClosingCashMinor, 'expectedClosingCash'),
    actualHandoverCash: parseStrictInt(r.actualHandoverCash ?? r.actualHandoverCashMinor, 'actualHandoverCash'),
    difference: parseStrictInt(r.difference ?? r.differenceMinor, 'difference'),
  };
}

export function normalizeSettlementEnvelope(rawPayload: unknown, isList: boolean): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (isList && Array.isArray(env.data)) return { ...env, data: env.data.map(normalizeSettlementItem) };
  if (!isList && env.data && typeof env.data === 'object') return { ...env, data: normalizeSettlementItem(env.data) };
  return rawPayload;
}

function normalizeCurrencyKpiItem(item: unknown): unknown {
  if (!item || typeof item !== 'object') return item;
  const c = item as Record<string, unknown>;
  return {
    currency: normalizeSettlementCurrency(typeof c.currency === 'string' ? c.currency : undefined),
    totalSettlements: parseStrictInt(c.totalSettlements ?? 0, 'totalSettlements'),
    pendingApprovalCount: parseStrictInt(c.pendingApprovalCount ?? 0, 'pendingApprovalCount'),
    approvedCount: parseStrictInt(c.approvedCount ?? 0, 'approvedCount'),
    discrepancyCount: parseStrictInt(c.discrepancyCount ?? 0, 'discrepancyCount'),
    expectedCashToday: parseStrictInt(c.expectedCashToday ?? c.expectedCashMinor ?? 0, 'expectedCashToday'),
    clearedCashToday: parseStrictInt(c.clearedCashToday ?? c.clearedCashMinor ?? 0, 'clearedCashToday'),
    pendingHandoverAmount: parseStrictInt(c.pendingHandoverAmount ?? c.pendingHandoverMinor ?? 0, 'pendingHandoverAmount'),
    discrepancyShortageAmount: parseStrictInt(c.discrepancyShortageAmount ?? c.discrepancyShortageMinor ?? 0, 'discrepancyShortageAmount'),
    discrepancySurplusAmount: parseStrictInt(c.discrepancySurplusAmount ?? c.discrepancySurplusMinor ?? 0, 'discrepancySurplusAmount'),
  };
}

export function normalizeSettlementKpiEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (!env.data || typeof env.data !== 'object') return rawPayload;
  const k = env.data as Record<string, unknown>;
  const surplusRaw = k.discrepancySurplusAmount ?? k.discrepancySurplusMinor;
  const businessDate = typeof k.businessDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k.businessDate.trim()) ? k.businessDate.trim() : undefined;
  return {
    ...env,
    data: {
      expectedCashToday: parseStrictInt(k.expectedCashToday ?? k.expectedCashMinor ?? k.expectedClosingCashMinor, 'expectedCashToday'),
      clearedCashToday: parseStrictInt(k.clearedCashToday ?? k.clearedCashMinor ?? k.approvedCashMinor, 'clearedCashToday'),
      pendingHandoverAmount: parseStrictInt(k.pendingHandoverAmount ?? k.pendingHandoverMinor ?? k.pendingAmountMinor, 'pendingHandoverAmount'),
      discrepancyShortageAmount: parseStrictInt(k.discrepancyShortageAmount ?? k.discrepancyShortageMinor ?? k.shortageAmountMinor, 'discrepancyShortageAmount'),
      ...(surplusRaw !== undefined && surplusRaw !== null ? { discrepancySurplusAmount: parseStrictInt(surplusRaw, 'discrepancySurplusAmount') } : {}),
      totalPendingCount: parseStrictInt(k.totalPendingCount ?? k.pendingCount, 'totalPendingCount'),
      totalFlaggedCount: parseStrictInt(k.totalFlaggedCount ?? k.flaggedCount, 'totalFlaggedCount'),
      ...(typeof k.currency === 'string' && k.currency.trim() ? { currency: normalizeSettlementCurrency(k.currency) } : {}),
      ...(Array.isArray(k.byCurrency) ? { byCurrency: k.byCurrency.map(normalizeCurrencyKpiItem) } : {}),
      ...(businessDate ? { businessDate } : {}),
      ...(typeof k.timezone === 'string' && k.timezone.trim() ? { timezone: k.timezone.trim() } : {}),
      ...(k.dateScope && typeof k.dateScope === 'object' ? { dateScope: k.dateScope } : {}),
    },
  };
}
