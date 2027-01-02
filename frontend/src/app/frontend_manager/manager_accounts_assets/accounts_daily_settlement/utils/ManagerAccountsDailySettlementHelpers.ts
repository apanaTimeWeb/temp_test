import {
  SETTLEMENT_ERROR_CODES,
  SETTLEMENT_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import {
  closingBalanceToMajorRupees,
  type DenominationCounts,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';
import type { ManagerDailySettlementKpis } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

const BACKEND_ERROR_CODE_KEYS: Readonly<Record<string, string>> = {
  'ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED': 'ALREADY_APPROVED',
  'ACCOUNTING.DAILY_SETTLEMENT.CONFLICT': 'CONFLICT',
  'ACCOUNTING.DAILY_SETTLEMENT.NOT_FOUND': 'NOT_FOUND',
  'ACCOUNTING.DAILY_SETTLEMENT.VALIDATION_FAILED': 'VALIDATION_FAILED',
  'ACCOUNTING.DAILY_SETTLEMENT.DB_UNAVAILABLE': 'DB_UNAVAILABLE',
  'ACCOUNTING.DAILY_SETTLEMENT.FORBIDDEN': 'FORBIDDEN',
  'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH': 'CONFLICT',
  'IDEMPOTENCY.REQUEST.IN_PROGRESS': 'CONFLICT',
};

/** Maps API error codes and HTTP statuses into safe localized translation messages, preserving actionable 4xx server messages. */
export function resolveSettlementErrorMessage(
  errorCode: string | undefined,
  statusCode: number | undefined,
  backendMessage: string | undefined,
  tErrors: (key: string) => string,
  fallbackKey: string,
): string {
  if (statusCode === SETTLEMENT_HTTP_STATUS.UNAUTHORIZED) return tErrors('UNAUTHORIZED');
  if (statusCode === SETTLEMENT_HTTP_STATUS.FORBIDDEN) {
    return resolveSafeApiErrorMessage(backendMessage, statusCode, tErrors('FORBIDDEN'));
  }
  if (errorCode === SETTLEMENT_ERROR_CODES.NETWORK_ERROR) return tErrors('NETWORK_ERROR');
  if (errorCode === SETTLEMENT_ERROR_CODES.REQUEST_TIMEOUT) return tErrors('TIMEOUT_ERROR');
  if (errorCode === SETTLEMENT_ERROR_CODES.INVALID_RESPONSE_SCHEMA) return tErrors('INVALID_CONTRACT');
  const mappedFallback = tErrors(errorCode && BACKEND_ERROR_CODE_KEYS[errorCode] ? BACKEND_ERROR_CODE_KEYS[errorCode]! : fallbackKey);
  return resolveSafeApiErrorMessage(backendMessage, statusCode, mappedFallback);
}

/** Computes initial note counts that sum toward the expected major-unit drawer balance. */
export function buildInitialDenominationCounts(closingBalanceMinor?: number | null): DenominationCounts {
  const exp = closingBalanceToMajorRupees(closingBalanceMinor);
  return {
    n500: Math.floor(exp / 500),
    n200: Math.floor((exp % 500) / 200),
    n100: Math.floor(((exp % 500) % 200) / 100),
    n50: 0,
    n20: 0,
    n10: 0,
    coins: 0,
  };
}

/** Sums physical currency notes and coins into major INR units. */
export function computeTotalPhysicalCash(counts?: Partial<DenominationCounts> | null): number {
  return (
    (Number(counts?.n500) || 0) * 500 +
    (Number(counts?.n200) || 0) * 200 +
    (Number(counts?.n100) || 0) * 100 +
    (Number(counts?.n50) || 0) * 50 +
    (Number(counts?.n20) || 0) * 20 +
    (Number(counts?.n10) || 0) * 10 +
    (Number(counts?.coins) || 0)
  );
}

/** Computes empty safe defaults for the handover form (zero hardcoded demo PII). */
export function buildHandoverFormDefaults(entry: Entry | null | undefined, defaultManagerName: string) {
  return {
    counts: buildInitialDenominationCounts(entry?.closingBalance),
    retainedFloat: 0,
    ownerName: '',
    managerName: entry?.settledBy?.trim() || defaultManagerName,
    bankReferenceNumber: entry?.bankReferenceNumber ?? '',
    managerNotes: entry?.managerNotes ?? '',
  };
}

/** Builds a shift settlement payload using live date-scoped KPIs when available (MGR-27.5). */
export function buildSettleShiftPayload(input: {
  shiftToSettle: string; entries: Entry[]; settlementDate: string; scopeBranchId: string | null;
  liveKpis?: ManagerDailySettlementKpis | null;
  options?: { settlementDate?: string; actualHandoverCashMinor?: number; retainedFloatMinor?: number; managerName?: string; managerNotes?: string; bankReferenceNumber?: string };
}) {
  const { shiftToSettle, entries, settlementDate, scopeBranchId, liveKpis, options } = input;
  const targetEntry = entries.find((e) => e.shift === shiftToSettle);
  const targetDate = options?.settlementDate || targetEntry?.settlementDate || settlementDate || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const siblings = entries.filter((e) => e.settlementDate === targetDate && e.shift.toLowerCase() !== shiftToSettle.toLowerCase());
  const useLive = Boolean(liveKpis) && Boolean(settlementDate) && settlementDate === targetDate;
  const retainedFloatMinor = options?.retainedFloatMinor ?? targetEntry?.retainedFloatMinor ?? 0;
  const openingBalance = targetEntry?.openingBalance ?? 0;
  const expectedCash = useLive && liveKpis
    ? Math.max(0, openingBalance + Math.max(0, liveKpis.totalCashCollected - siblings.reduce((s, e) => s + e.cashCollected, 0)) - Math.max(0, liveKpis.totalExpenses - siblings.reduce((s, e) => s + e.expenses, 0)) - retainedFloatMinor)
    : Math.max(0, Math.round(Number(targetEntry?.closingBalance ?? targetEntry?.cashCollected ?? 0)) - retainedFloatMinor);
  return {
    branchId: targetEntry?.branchId ?? scopeBranchId ?? undefined, settlementDate: targetDate,
    actualHandoverCashMinor: options?.actualHandoverCashMinor ?? expectedCash, retainedFloatMinor,
    openingCashMinor: targetEntry?.openingBalance, managerName: options?.managerName,
    managerNotes: options?.managerNotes, bankReferenceNumber: options?.bankReferenceNumber,
  };
}
