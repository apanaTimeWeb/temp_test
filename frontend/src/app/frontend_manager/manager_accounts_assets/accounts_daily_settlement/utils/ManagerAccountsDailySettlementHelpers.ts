import {
  SETTLEMENT_ERROR_CODES,
  SETTLEMENT_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import {
  closingBalanceToMajorRupees,
  type DenominationCounts,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';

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

const RAW_KEY_PREFIXES = ['MANAGER.', 'ACCOUNTING.', 'IDEMPOTENCY.', 'errors.', 'messages.'] as const;

/** Maps API error codes and HTTP statuses into safe localized translation messages without exposing raw JS errors or i18n keys. */
export function resolveSettlementErrorMessage(
  errorCode: string | undefined,
  statusCode: number | undefined,
  backendMessage: string | undefined,
  tErrors: (key: string) => string,
  fallbackKey: string,
): string {
  if (statusCode === SETTLEMENT_HTTP_STATUS.UNAUTHORIZED) return tErrors('UNAUTHORIZED');
  if (statusCode === SETTLEMENT_HTTP_STATUS.FORBIDDEN) return tErrors('FORBIDDEN');
  if (errorCode === SETTLEMENT_ERROR_CODES.NETWORK_ERROR) return tErrors('NETWORK_ERROR');
  if (errorCode === SETTLEMENT_ERROR_CODES.REQUEST_TIMEOUT) return tErrors('TIMEOUT_ERROR');
  if (errorCode === SETTLEMENT_ERROR_CODES.INVALID_RESPONSE_SCHEMA) return tErrors('INVALID_CONTRACT');
  if (errorCode && BACKEND_ERROR_CODE_KEYS[errorCode]) return tErrors(BACKEND_ERROR_CODE_KEYS[errorCode]!);
  const trimmed = backendMessage?.trim() ?? '';
  if (trimmed.length > 0 && !RAW_KEY_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return trimmed;
  }
  return tErrors(fallbackKey);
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
