/** Canonical types owned by manager assets_maintenance. */
export type ManagerAssetsMaintenanceStatus = 'pending' | 'in-progress' | 'completed';
export type MaintenancePriority = 'routine' | 'urgent' | 'emergency';
export type MaintenanceType = 'preventive' | 'breakdown' | 'inspection';
export type MaintenancePaymentSource = 'petty_cash' | 'bank_direct';

export type MaintenanceSortField =
  | 'assetName'
  | 'issue'
  | 'reportedDate'
  | 'scheduledDate'
  | 'vendor'
  | 'cost'
  | 'status';

export interface MaintenanceLogItem {
  id: number;
  backendId?: string;
  assetId?: string;
  expenseId?: string | null;
  assetName: string;
  issue: string;
  reportedDate: string;
  scheduledDate: string;
  vendor: string;
  cost: number;
  currency?: string;
  status: ManagerAssetsMaintenanceStatus;
  priority?: MaintenancePriority;
  type?: MaintenanceType;
  autoPostToExpenses?: boolean;
  expensePostedId?: number | null;
  expensePaymentSource?: MaintenancePaymentSource;
}

export interface MaintenanceAssetOption {
  id?: string;
  name: string;
  category: string;
  location: string;
  status: string;
}

export interface CreateMaintenanceOrderPayload {
  assetId: string;
  issue: string;
  scheduledDate?: string;
  vendorName?: string;
  costMinor: number;
  priority?: 'ROUTINE' | 'URGENT' | 'EMERGENCY';
  maintenanceType?: 'PREVENTIVE' | 'BREAKDOWN' | 'INSPECTION';
  autoPostToExpenses?: boolean;
  expensePaymentSource?: 'PETTY_CASH' | 'BANK_DIRECT';
}

export interface MaintenanceQueryParams {
  page?: number;
  limit?: number;
  branchId?: string;
  status?: string;
  priority?: string;
  maintenanceType?: string;
  search?: string;
}

export interface ManagerAssetsMaintenanceLog {
  id: number;
  assetName: string;
  issue: string;
  reportedDate: string;
  scheduledDate: string;
  vendor: string;
  cost: number;
  currency?: string;
  status: ManagerAssetsMaintenanceStatus;
}

export interface ManagerAssetsMaintenanceMainProps {
  view?: string;
  id?: string;
}
