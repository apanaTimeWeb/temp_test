// RESPONSIBILITY: Internal TypeScript contracts for manager assets register service, repositories, and controllers.
// FLOW: controllers -> services -> repositories -> mappers

import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type { ManagerAssetRegisterStatus } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

export interface ManagerAssetRegisterActorContext {
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
  readonly actorRole?: string;
}

export interface ManagerAssetRegisterRow {
  readonly id: string;
  readonly branchId: string;
  readonly assetCode: string;
  readonly name: string;
  readonly category: string;
  readonly locationWithinBranch: string | null;
  readonly purchaseDate: string | null;
  readonly purchaseCostMinor: string | number;
  readonly currentBookValueMinor: string | number;
  readonly currency: string;
  readonly vendorName: string | null;
  readonly warrantyExpiryDate: string | null;
  readonly amcStatus: string;
  readonly status: string;
  readonly serialNumber: string | null;
  readonly notes: string | null;
}

export interface ManagerAssetRegisterListFilters {
  readonly branchId?: string;
  readonly status?: ManagerAssetRegisterStatus;
  readonly category?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerAssetRegisterKpisResult {
  readonly totalAssets: number;
  readonly operationalCount: number;
  readonly maintenanceRequiredCount: number;
  readonly underRepairCount: number;
  readonly disposedCount: number;
  readonly totalBookValueMinor: string;
  readonly currency: string;
}

export interface ManagerAssetRegisterListResult {
  readonly items: ManagerAssetRegisterDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerAssetRegisterExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}

export interface ManagerAssetRegisterUpdateOutcome {
  readonly asset: ManagerAssetRegisterDomain;
  readonly previousStatus: string;
  readonly previousName: string;
}

export interface ManagerAssetRegisterDeleteOutcome {
  readonly id: string;
  readonly branchId: string;
  readonly assetCode: string;
  readonly previousStatus: string;
}
