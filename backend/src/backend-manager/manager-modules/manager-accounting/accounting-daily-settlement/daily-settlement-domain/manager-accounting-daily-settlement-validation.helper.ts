// RESPONSIBILITY: Pure validation, PG error code extraction, and CSV payload builder helpers for daily cash settlements.
// FLOW: ManagerAccountingDailySettlementService -> manager-accounting-daily-settlement-validation.helper.ts

import {
  MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY,
  MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import { ManagerAccountingDailySettlementValidationException } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';
import {
  escapeCsvCell,
  formatMinorToMajorCsv,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement.mapper.js';

import type { ManagerDailySettlementDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type { ManagerDailySettlementExportResult } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

export function extractSettlementPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

export function assertSettlementUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerAccountingDailySettlementValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertSettlementValidDate(raw: string | undefined, field: string): string | undefined {
  if (!raw?.trim()) return undefined;
  const match = DATE_PREFIX_RE.exec(raw.trim());
  if (!match) {
    throw new ManagerAccountingDailySettlementValidationException(`Valid ${field} date is required`);
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerAccountingDailySettlementValidationException(`Invalid calendar date for ${field}`);
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function buildSettlementsCsvExport(
  rows: ManagerDailySettlementDomain[],
  totalMatching: number,
  maxRows: number,
  businessDateRaw?: string,
): ManagerDailySettlementExportResult {
  const bounded = rows.slice(0, maxRows);
  const businessDate =
    businessDateRaw ||
    new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE }).format(new Date());
  const header =
    'Date,Shift,Manager,Currency,Opening Cash,Cash Collected,UPI Collected,Card Collected,Bank Collected,Expenses,Expected Closing,Actual Handover,Retained Float,Difference,Bank Reference,Manager Notes,Status';
  const lines = bounded.map((r) => {
    const c = r.currency || MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY;
    const fmt = (n: number) => escapeCsvCell(formatMinorToMajorCsv(n, c));
    return [
      escapeCsvCell(r.settlementDate),
      escapeCsvCell(r.shiftName),
      escapeCsvCell(r.managerName),
      escapeCsvCell(c),
      fmt(r.openingCashMinor),
      fmt(r.cashCollectedMinor),
      fmt(r.upiCollectedMinor),
      fmt(r.cardCollectedMinor ?? 0),
      fmt(r.bankCollectedMinor ?? 0),
      fmt(r.expensesPaidMinor),
      fmt(r.expectedClosingCashMinor),
      fmt(r.actualHandoverCashMinor),
      fmt(r.retainedFloatMinor ?? 0),
      fmt(r.differenceMinor),
      escapeCsvCell(r.bankReferenceNumber ?? ''),
      escapeCsvCell(r.managerNotes ?? ''),
      escapeCsvCell(r.status),
    ].join(',');
  });
  return {
    filename: `manager-daily-settlements-${businessDate}.csv`,
    csv: `\uFEFF${[header, ...lines].join('\r\n')}`,
    count: bounded.length,
    totalMatching,
    truncated: totalMatching > bounded.length,
  };
}
