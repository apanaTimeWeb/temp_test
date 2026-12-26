// RESPONSIBILITY: Internal SQL row, input, audit, and outbox types for assets register.
// FLOW: mappers | repositories | services -> admin-assets-register.types.ts

import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

export interface AdminAssetSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly asset_code: string;
  readonly name: string;
  readonly category: string;
  readonly location_within_branch: string | null;
  readonly purchase_date: Date | string | null;
  readonly purchase_cost_minor: string;
  readonly current_book_value_minor: string;
  readonly currency: string;
  readonly vendor_name: string | null;
  readonly vendor_contact: string | null;
  readonly warranty_expiry_date: Date | string | null;
  readonly amc_status: string;
  readonly amc_vendor_name: string | null;
  readonly amc_vendor_contact: string | null;
  readonly amc_expiry_date: Date | string | null;
  readonly last_service_date: Date | string | null;
  readonly next_scheduled_service_date: Date | string | null;
  readonly status: string;
  readonly serial_number: string | null;
  readonly notes: string | null;
  readonly revision: number;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export interface AdminAssetKpisSqlRow {
  readonly total_assets: number;
  readonly operational_count: number;
  readonly maintenance_required_count: number;
  readonly under_repair_count: number;
  readonly disposed_count: number;
  readonly active_amc_count: number;
  readonly expired_amc_count: number;
  readonly warranty_expiring_soon_count: number;
  readonly total_purchase_cost_minor: string;
  readonly total_book_value_minor: string;
  readonly currency?: string | null;
}

export interface AdminAssetListFilter {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly category?: AdminAssetCategory;
  readonly status?: AdminAssetStatus;
  readonly amcStatus?: AdminAssetAmcStatus;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminAssetCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly assetCode: string;
  readonly name: string;
  readonly category: AdminAssetCategory;
  readonly locationWithinBranch: string;
  readonly purchaseDate: string;
  readonly purchaseCostMinor: string;
  readonly currentBookValueMinor: string;
  readonly currency: string;
  readonly vendorName: string;
  readonly vendorContact: string | null;
  readonly warrantyExpiryDate: string | null;
  readonly amcStatus: AdminAssetAmcStatus;
  readonly amcVendorName: string | null;
  readonly amcVendorContact: string | null;
  readonly amcExpiryDate: string | null;
  readonly lastServiceDate: string | null;
  readonly nextScheduledServiceDate: string | null;
  readonly status: AdminAssetStatus;
  readonly serialNumber: string | null;
  readonly notes: string | null;
}

export interface AdminAssetUpdatePatch {
  readonly name?: string;
  readonly category?: AdminAssetCategory;
  readonly locationWithinBranch?: string;
  readonly purchaseCostMinor?: string;
  readonly currentBookValueMinor?: string;
  readonly vendorName?: string;
  readonly vendorContact?: string | null;
  readonly warrantyExpiryDate?: string | null;
  readonly status?: AdminAssetStatus;
  readonly lastServiceDate?: string | null;
  readonly nextScheduledServiceDate?: string | null;
  readonly serialNumber?: string | null;
  readonly notes?: string | null;
}

export interface AdminAssetUpdateAmcPatch {
  readonly amcStatus: AdminAssetAmcStatus;
  readonly amcVendorName?: string | null;
  readonly amcVendorContact?: string | null;
  readonly amcExpiryDate?: string | null;
  readonly lastServiceDate?: string | null;
  readonly nextScheduledServiceDate?: string | null;
  readonly notes?: string | null;
}

export interface AdminAssetAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
}

export interface AdminAssetOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
