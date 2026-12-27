// RESPONSIBILITY: Pure row-to-domain mapper, safe BigInt minor-unit conversion, and CSV injection sanitizer (Rules 70, 73, 89).
// FLOW: ManagerAssetsMaintenanceReadRepository | Repository | Service -> ManagerAssetsMaintenanceMapper -> Domain / CSV

import { ManagerAssetsMaintenanceValidationException } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-exceptions/manager-assets-maintenance.exceptions.js';

import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type { ManagerAssetMaintenanceRow } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]|^[\t\r]/;
const ZERO_DECIMAL_CURRENCIES = new Set(['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF']);

/** Formats integer minor-unit amount as exact major-unit decimal string without float drift. */
export function formatMinorToMajorCsv(minor: number | bigint, currency = 'INR'): string {
  const bi = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(minor));
  const neg = bi < 0n;
  const abs = neg ? -bi : bi;
  if (ZERO_DECIMAL_CURRENCIES.has(currency.trim().toUpperCase())) return `${neg ? '-' : ''}${abs.toString()}`;
  return `${neg ? '-' : ''}${(abs / 100n).toString()}.${(abs % 100n).toString().padStart(2, '0')}`;
}

/**
 * Parses PostgreSQL BIGINT/INTEGER values strictly into safe JS integers without float casting.
 */
export function parseSafeMinorInt(value: string | number | null | undefined, field: string): number {
  if (value === null || value === undefined || value === '') return 0;
  const bi = typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(String(value).trim());
  if (bi > BigInt(Number.MAX_SAFE_INTEGER) || bi < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new ManagerAssetsMaintenanceValidationException(`Amount overflow detected for ${field}`);
  }
  return Number(bi);
}

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46).
 */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Pure mapper converting maintenance log DB rows into ManagerAssetMaintenanceDomain.
 */
export class ManagerAssetsMaintenanceMapper {
  static toDomain(row: ManagerAssetMaintenanceRow): ManagerAssetMaintenanceDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      assetId: row.assetId,
      assetCode: row.assetCode,
      assetName: row.assetName,
      locationWithinBranch: row.locationWithinBranch ?? null,
      expenseId: row.expenseId ?? null,
      issue: row.issue,
      reportedDate: row.reportedDate,
      scheduledDate: row.scheduledDate ?? null,
      completedDate: row.completedDate ?? null,
      vendorName: row.vendorName ?? null,
      costMinor: parseSafeMinorInt(row.costMinor, 'costMinor'),
      currency: row.currency,
      status: row.status,
      ...(row.priority ? { priority: row.priority.trim().toLowerCase() } : {}),
      ...(row.maintenanceType ? { maintenanceType: row.maintenanceType.trim().toLowerCase() } : {}),
      ...(typeof row.autoPostToExpenses === 'boolean' ? { autoPostToExpenses: row.autoPostToExpenses } : {}),
      ...(row.expensePaymentSource
        ? {
            expensePaymentSource:
              row.expensePaymentSource.trim().toUpperCase() === 'BANK_DIRECT'
                ? ('bank_direct' as const)
                : ('petty_cash' as const),
          }
        : {}),
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
