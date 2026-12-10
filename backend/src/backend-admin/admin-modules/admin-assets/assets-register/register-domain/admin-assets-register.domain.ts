// RESPONSIBILITY: Pure domain models for assets register and KPI summary.
// FLOW: AdminAssetsRegisterCommandController | AdminAssetsRegisterCreateDto | AdminAssetsRegisterQueryController | AdminAssetsRegisterRepository | +5 more -> admin-assets-register.domain.ts

export type AdminAssetCategory =
  | 'AC_HVAC'
  | 'INVERTER_POWER'
  | 'FURNITURE'
  | 'WATER_PURIFIER'
  | 'CCTV_SECURITY'
  | 'NETWORK_HARDWARE'
  | 'ELECTRONICS'
  | 'OTHER';

export type AdminAssetStatus = 'OPERATIONAL' | 'MAINTENANCE_REQUIRED' | 'UNDER_REPAIR' | 'DISPOSED';

export type AdminAssetAmcStatus = 'ACTIVE_AMC' | 'UNDER_WARRANTY' | 'EXPIRED_NO_AMC' | 'NOT_APPLICABLE';

export interface AdminAssetDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly assetCode: string;
  readonly name: string;
  readonly category: AdminAssetCategory;
  readonly locationWithinBranch: string | null;
  readonly purchaseDate: string | null;
  readonly purchaseCostMinor: string;
  readonly currentBookValueMinor: string;
  readonly currency: string;
  readonly vendorName: string | null;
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
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminAssetsRegisterKpisDomain {
  readonly totalAssets: number;
  readonly operationalCount: number;
  readonly maintenanceRequiredCount: number;
  readonly underRepairCount: number;
  readonly disposedCount: number;
  readonly activeAmcCount: number;
  readonly expiredAmcCount: number;
  readonly totalPurchaseCostMinor: string;
  readonly totalBookValueMinor: string;
  readonly currency: string;
}
