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
  status: ManagerAssetsRegisterStatus;
  vendorName?: string;
  serialNumber?: string;
  notes?: string;
};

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
  page?: number;
  limit?: number;
}
