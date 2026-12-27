// RESPONSIBILITY: TypeScript domain types and filter parameters for admin assets maintenance viewer.
// FLOW: api/ | hooks/ | components/ -> AdminAssetsMaintenanceTypes.ts

export type AdminMaintenanceStatus = 'PENDING' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
export type AdminMaintenancePriority = 'ROUTINE' | 'URGENT' | 'EMERGENCY';
export type AdminMaintenanceType = 'PREVENTIVE' | 'BREAKDOWN' | 'INSPECTION';
export type AdminMaintenanceExpenseSource = 'PETTY_CASH' | 'BANK_DIRECT';

export interface AdminAssetMaintenanceLog {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly assetId: string;
  readonly assetCode: string | null;
  readonly assetName: string | null;
  readonly expenseId: string | null;
  readonly issue: string;
  readonly reportedDate: string;
  readonly scheduledDate: string | null;
  readonly completedDate: string | null;
  readonly vendorName: string | null;
  readonly costMinor: string;
  readonly currency: string;
  readonly status: AdminMaintenanceStatus;
  readonly priority: AdminMaintenancePriority;
  readonly maintenanceType: AdminMaintenanceType;
  readonly autoPostToExpenses: boolean;
  readonly expensePaymentSource: AdminMaintenanceExpenseSource | null;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminAssetMaintenanceKpis {
  readonly totalLogs: number;
  readonly pendingCount: number;
  readonly inProgressCount: number;
  readonly completedCount: number;
  readonly completedCostMinor: string;
  readonly currency: string;
}

export interface AdminAssetsMaintenanceMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface AdminAssetsMaintenanceListResult {
  readonly items: AdminAssetMaintenanceLog[];
  readonly meta: AdminAssetsMaintenanceMeta;
}

export interface AdminAssetsMaintenanceFilterParams {
  readonly branchId?: string;
  readonly status?: string;
  readonly priority?: string;
  readonly maintenanceType?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}
