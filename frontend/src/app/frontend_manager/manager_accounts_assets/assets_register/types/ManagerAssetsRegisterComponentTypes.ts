/** Module-local component props and UI/state types for manager assets_register. */
import type { ManagerAssetsRegisterSearchParams } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterMainTypes';
import type { ReactNode } from 'react';

export type ManagerAssetsRegisterEmptyStateProps = {
  children: ReactNode;
  className?: string;
  testId?: string;
};

export type ManagerAssetsRegisterPageProps = {
  searchParams?: Promise<ManagerAssetsRegisterSearchParams>;
};

export type ManagerAssetsRegisterCategoryTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'purple';

export type ManagerAssetsRegisterStatus = 'active' | 'maintenance' | 'disposed';

export type ManagerAssetsRegisterAsset = {
  id: number;
  backendId?: string;
  assetCode?: string;
  branchId?: string;
  name: string;
  category: string;
  purchaseDate: string;
  warrantyExpiryDate?: string;
  purchaseValue: number;
  currentValue: number;
  currency?: string;
  location: string;
  amcStatus?: string;
  status: ManagerAssetsRegisterStatus;
  vendorName?: string;
  serialNumber?: string;
  notes?: string;
};

export interface ManagerAssetsRegisterUpdatePayload {
  name?: string;
  category?: string;
  locationWithinBranch?: string;
  purchaseDate?: string;
  warrantyExpiryDate?: string;
  purchaseCostMinor?: number;
  currentBookValueMinor?: number;
  currency?: string;
  vendorName?: string;
  serialNumber?: string;
  status?: string;
  notes?: string;
}

export interface ManagerAssetsRegisterKpis {
  totalAssets: number;
  operationalCount: number;
  maintenanceRequiredCount: number;
  underRepairCount: number;
  disposedCount: number;
  totalBookValueMinor: string;
  currency: string;
}

export type ManagerAssetsRegisterSortField =
  | 'name'
  | 'category'
  | 'purchaseDate'
  | 'purchaseValue'
  | 'currentValue'
  | 'location'
  | 'status';

export interface ManagerAssetsRegisterQueryParams {
  branchId?: string;
  status?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}
