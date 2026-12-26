// RESPONSIBILITY: Pure mapper and normalizers between PostgreSQL admin_assets rows and domain models.
// FLOW: repositories | services -> admin-assets-register.mapper.ts -> domain / DB-safe values

import { Logger } from '@nestjs/common';

import {
  ADMIN_ASSETS_REGISTER_DATE_RE,
  ADMIN_ASSETS_REGISTER_MAX_BIGINT,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';

import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetDomain,
  AdminAssetStatus,
  AdminAssetsRegisterKpisDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';
import type {
  AdminAssetKpisSqlRow,
  AdminAssetSqlRow,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-types/admin-assets-register.types.js';

function formatPgDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  return String(value).slice(0, 10);
}

/** Maps API AMC status values to labels accepted by live PG enum admin_assets_amc_status_enum. */
export function toDbAmcStatus(status: AdminAssetAmcStatus): string {
  return status === 'NOT_APPLICABLE' ? 'NONE' : status;
}

const assetMapperLogger = new Logger('AdminAssetsRegisterMapper');

/** Maps live PG enum labels back to canonical frontend/API AMC status values. */
export function fromDbAmcStatus(status: string): AdminAssetAmcStatus {
  if (status === 'NONE' || status === 'NOT_APPLICABLE') return 'NOT_APPLICABLE';
  if (status === 'ACTIVE' || status === 'ACTIVE_AMC') return 'ACTIVE_AMC';
  if (status === 'EXPIRED' || status === 'EXPIRED_NO_AMC') return 'EXPIRED_NO_AMC';
  if (status === 'UNDER_WARRANTY') return 'UNDER_WARRANTY';
  assetMapperLogger.warn(`Unexpected admin_assets.amc_status: ${status}`);
  return 'NOT_APPLICABLE';
}
export function fromDbAssetStatus(status: string): AdminAssetStatus {
  if (status === 'ACTIVE' || status === 'OPERATIONAL') return 'OPERATIONAL';
  if (status === 'RETIRED' || status === 'DISPOSED') return 'DISPOSED';
  if (status === 'MAINTENANCE_REQUIRED' || status === 'UNDER_REPAIR') return status;
  assetMapperLogger.warn(`Unexpected admin_assets.status: ${status}`);
  return 'OPERATIONAL';
}
export function escapeLikePattern(raw: string): string { return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_'); }

export function isValidCalendarDate(value: string): boolean {
  if (!ADMIN_ASSETS_REGISTER_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isValidNonNegativePgBigInt(value: string): boolean {
  if (!/^\d{1,19}$/.test(value)) return false;
  try { const parsed = BigInt(value); return parsed >= 0n && parsed <= ADMIN_ASSETS_REGISTER_MAX_BIGINT; } catch { return false; }
}

export function mapAdminAssetRowToDomain(row: AdminAssetSqlRow): AdminAssetDomain {
  return {
    id: row.id, libraryId: row.library_id, branchId: row.branch_id, branchName: row.branch_name ?? null,
    assetCode: row.asset_code, name: row.name, category: row.category as AdminAssetCategory,
    locationWithinBranch: row.location_within_branch, purchaseDate: formatPgDate(row.purchase_date),
    purchaseCostMinor: String(row.purchase_cost_minor ?? '0'), currentBookValueMinor: String(row.current_book_value_minor ?? '0'),
    currency: row.currency ?? 'INR', vendorName: row.vendor_name, vendorContact: row.vendor_contact,
    warrantyExpiryDate: formatPgDate(row.warranty_expiry_date), amcStatus: fromDbAmcStatus(row.amc_status),
    amcVendorName: row.amc_vendor_name, amcVendorContact: row.amc_vendor_contact, amcExpiryDate: formatPgDate(row.amc_expiry_date),
    lastServiceDate: formatPgDate(row.last_service_date), nextScheduledServiceDate: formatPgDate(row.next_scheduled_service_date),
    status: fromDbAssetStatus(row.status), serialNumber: row.serial_number, notes: row.notes, revision: Number(row.revision ?? 0),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function mapAdminAssetsKpisRowToDomain(row: AdminAssetKpisSqlRow | undefined): AdminAssetsRegisterKpisDomain {
  return {
    totalAssets: Number(row?.total_assets ?? 0),
    operationalCount: Number(row?.operational_count ?? 0),
    maintenanceRequiredCount: Number(row?.maintenance_required_count ?? 0),
    underRepairCount: Number(row?.under_repair_count ?? 0),
    disposedCount: Number(row?.disposed_count ?? 0),
    activeAmcCount: Number(row?.active_amc_count ?? 0),
    expiredAmcCount: Number(row?.expired_amc_count ?? 0),
    warrantyExpiringSoonCount: Number(row?.warranty_expiring_soon_count ?? 0),
    totalPurchaseCostMinor: String(row?.total_purchase_cost_minor ?? '0'),
    totalBookValueMinor: String(row?.total_book_value_minor ?? '0'),
    currency: row?.currency ?? 'INR',
  };
}
