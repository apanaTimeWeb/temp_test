// RESPONSIBILITY: Pure mapper transforming SQL rows from admin_assets into AdminAssetDomain.
// FLOW: AdminAssetsRegisterRepository | AdminAssetsRegisterRepositoryBase -> admin-assets-register.mapper.ts -> mapped output

import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetDomain,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

export interface AdminAssetSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  asset_code: string;
  name: string;
  category: string;
  location_within_branch: string | null;
  purchase_date: string | null;
  purchase_cost_minor: string;
  current_book_value_minor: string;
  currency: string;
  vendor_name: string | null;
  vendor_contact: string | null;
  warranty_expiry_date: string | null;
  amc_status: string;
  amc_vendor_name: string | null;
  amc_vendor_contact: string | null;
  amc_expiry_date: string | null;
  last_service_date: string | null;
  next_scheduled_service_date: string | null;
  status: string;
  serial_number: string | null;
  notes: string | null;
  revision: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export function mapAdminAssetRowToDomain(row: AdminAssetSqlRow): AdminAssetDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    assetCode: row.asset_code,
    name: row.name,
    category: row.category as AdminAssetCategory,
    locationWithinBranch: row.location_within_branch,
    purchaseDate: row.purchase_date ? String(row.purchase_date).slice(0, 10) : null,
    purchaseCostMinor: String(row.purchase_cost_minor ?? '0'),
    currentBookValueMinor: String(row.current_book_value_minor ?? '0'),
    currency: row.currency ?? 'INR',
    vendorName: row.vendor_name,
    vendorContact: row.vendor_contact,
    warrantyExpiryDate: row.warranty_expiry_date ? String(row.warranty_expiry_date).slice(0, 10) : null,
    amcStatus: row.amc_status as AdminAssetAmcStatus,
    amcVendorName: row.amc_vendor_name,
    amcVendorContact: row.amc_vendor_contact,
    amcExpiryDate: row.amc_expiry_date ? String(row.amc_expiry_date).slice(0, 10) : null,
    lastServiceDate: row.last_service_date ? String(row.last_service_date).slice(0, 10) : null,
    nextScheduledServiceDate: row.next_scheduled_service_date
      ? String(row.next_scheduled_service_date).slice(0, 10)
      : null,
    status: row.status as AdminAssetStatus,
    serialNumber: row.serial_number,
    notes: row.notes,
    revision: Number(row.revision ?? 1),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
