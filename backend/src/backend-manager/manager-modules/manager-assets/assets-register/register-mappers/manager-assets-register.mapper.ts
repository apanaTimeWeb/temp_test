// RESPONSIBILITY: Pure row-to-domain mapper, safe BigInt minor-unit conversion, and CSV injection sanitizer (Rules 70, 73, 89).
// FLOW: ManagerAssetsRegisterReadRepository | Repository | Service -> ManagerAssetsRegisterMapper -> Domain / CSV

import { ManagerAssetsRegisterValidationException } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';

import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type { ManagerAssetRegisterRow } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-types/manager-assets-register.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;

/**
 * Parses PostgreSQL BIGINT values strictly into safe JS integers without float casting.
 */
export function parseSafeMinorInt(value: string | number | null | undefined, field: string): number {
  if (value === null || value === undefined || value === '') return 0;
  const bi = typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(String(value).trim());
  if (bi > BigInt(Number.MAX_SAFE_INTEGER) || bi < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new ManagerAssetsRegisterValidationException(`Amount overflow detected for ${field}`);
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
 * Pure mapper converting admin_assets DB rows into ManagerAssetRegisterDomain.
 */
export class ManagerAssetsRegisterMapper {
  static toDomain(row: ManagerAssetRegisterRow): ManagerAssetRegisterDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      assetCode: row.assetCode,
      name: row.name,
      category: row.category,
      locationWithinBranch: row.locationWithinBranch ?? null,
      purchaseDate: row.purchaseDate ?? null,
      purchaseCostMinor: parseSafeMinorInt(row.purchaseCostMinor, 'purchaseCostMinor'),
      currentBookValueMinor: parseSafeMinorInt(row.currentBookValueMinor, 'currentBookValueMinor'),
      currency: row.currency,
      vendorName: row.vendorName ?? null,
      warrantyExpiryDate: row.warrantyExpiryDate ?? null,
      amcStatus: row.amcStatus,
      status: row.status,
      serialNumber: row.serialNumber ?? null,
      notes: row.notes ?? null,
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
