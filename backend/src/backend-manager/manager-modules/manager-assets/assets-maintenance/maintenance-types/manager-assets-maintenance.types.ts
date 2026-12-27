// RESPONSIBILITY: Isolated type contracts for manager asset maintenance logs (Rule 4).
// FLOW: repositories | services | controllers -> manager-assets-maintenance.types.ts

import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type { ManagerAssetMaintenanceStatus } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

export interface ManagerAssetMaintenanceRow {
  readonly id: string;
  readonly branchId: string;
  readonly assetId: string;
  readonly assetCode: string;
  readonly assetName: string;
  readonly locationWithinBranch: string | null;
  readonly expenseId: string | null;
  readonly issue: string;
  readonly reportedDate: string;
  readonly scheduledDate: string | null;
  readonly completedDate: string | null;
  readonly vendorName: string | null;
  readonly costMinor: string | number;
  readonly currency: string;
  readonly status: string;
  readonly priority?: string | null;
  readonly maintenanceType?: string | null;
  readonly autoPostToExpenses?: boolean | null;
  readonly expensePaymentSource?: string | null;
}

export interface ManagerAssetOptionItem {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly locationWithinBranch: string | null;
  readonly status: string;
}

export interface ManagerAssetMaintenanceListFilters {
  readonly branchId?: string;
  readonly status?: ManagerAssetMaintenanceStatus;
  readonly priority?: 'ROUTINE' | 'URGENT' | 'EMERGENCY';
  readonly maintenanceType?: 'PREVENTIVE' | 'BREAKDOWN' | 'INSPECTION';
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerAssetMaintenanceKpisResult {
  readonly totalLogs: number;
  readonly pendingCount: number;
  readonly inProgressCount: number;
  readonly completedCount: number;
  readonly completedCostMinor: string;
  readonly currency: string;
}

export interface ManagerAssetMaintenanceListResult {
  readonly items: ManagerAssetMaintenanceDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerAssetMaintenanceActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
}

export interface ManagerAssetMaintenanceExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}

export interface ManagerAssetMaintenanceDeleteOutcome {
  readonly id: string;
  readonly branchId: string;
  readonly assetId: string;
  readonly previousStatus: string;
}

export interface ManagerAssetMaintenanceUpdateOutcome {
  readonly log: ManagerAssetMaintenanceDomain;
  readonly previousStatus: string;
  readonly createdExpenseId: string | null;
}
