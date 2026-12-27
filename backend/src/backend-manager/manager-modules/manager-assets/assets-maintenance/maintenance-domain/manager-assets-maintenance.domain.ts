// RESPONSIBILITY: Domain contracts for manager asset maintenance logs.
// FLOW: ManagerAssetsMaintenanceCommandController | ManagerAssetsMaintenanceQueryController | ManagerAssetsMaintenanceRepository | ManagerAssetsMaintenanceService -> manager-assets-maintenance.domain.ts

export interface ManagerAssetMaintenanceDomain {
  id: string;
  branchId: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  locationWithinBranch: string | null;
  expenseId: string | null;
  issue: string;
  reportedDate: string;
  scheduledDate: string | null;
  completedDate: string | null;
  vendorName: string | null;
  costMinor: number;
  currency: string;
  status: string;
  priority?: string;
  maintenanceType?: string;
  autoPostToExpenses?: boolean;
  expensePaymentSource?: 'petty_cash' | 'bank_direct';
}
