// RESPONSIBILITY: Pure row-to-domain mapper, safe BigInt minor-unit conversion, and CSV injection sanitizer (Rules 70, 73, 89).
// FLOW: ManagerAccountingExpensesReadRepository | Repository | Service -> ManagerAccountingExpensesMapper -> Domain / CSV

import { ManagerAccountingExpensesValidationException } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-exceptions/manager-accounting-expenses.exceptions.js';

import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type { ManagerExpenseRow } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-types/manager-accounting-expenses.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]|^[\t\r]/;

/**
 * Parses PostgreSQL BIGINT/INTEGER values strictly into safe JavaScript integers without float casting.
 */
export function parseSafeMinorInt(value: string | number | null | undefined, field: string): number {
  if (value === null || value === undefined || value === '') return 0;
  const bi = typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(String(value).trim());
  if (bi > BigInt(Number.MAX_SAFE_INTEGER) || bi < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new ManagerAccountingExpensesValidationException(`Amount overflow detected for ${field}`);
  }
  return Number(bi);
}

/** Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46). */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Formats integer minor units into decimal major units for human-readable CSV exports (Rule 109). */
export function formatMinorToMajorCsv(minor: number, currency = 'INR'): string {
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(minor));
  if (digits === 0) return `${sign}${abs}`;
  const divisor = 10 ** digits;
  return `${sign}${Math.floor(abs / divisor)}.${String(abs % divisor).padStart(digits, '0')}`;
}

/**
 * Pure mapper converting DB expense rows into ManagerAccountingExpenseDomain.
 */
export class ManagerAccountingExpensesMapper {
  static toDomain(row: ManagerExpenseRow): ManagerAccountingExpenseDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      expenseDate: row.expenseDate,
      categoryId: row.categoryId ?? null,
      categoryName: row.categoryName,
      description: row.description,
      amountMinor: parseSafeMinorInt(row.amountMinor, 'amountMinor'),
      currency: row.currency,
      paidBy: row.paidBy ?? null,
      mode: row.mode,
      vendorName: row.vendorName ?? null,
      voucherNo: row.voucherNo ?? null,
      receiptUrl: row.receiptUrl ?? null,
      isPettyCashRequest: Boolean(row.isPettyCashRequest),
      requestedBy: row.requestedBy ?? null,
      status: row.status,
      notes: row.notes ?? null,
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
