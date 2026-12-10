// RESPONSIBILITY: Domain contracts for manager branch asset register.
// FLOW: ManagerAssetsRegisterCommandController | ManagerAssetsRegisterQueryController | ManagerAssetsRegisterRepository | ManagerAssetsRegisterService -> manager-assets-register.domain.ts

export interface ManagerAssetRegisterDomain {
  id: string;
  branchId: string;
  assetCode: string;
  name: string;
  category: string;
  locationWithinBranch: string | null;
  purchaseDate: string | null;
  purchaseCostMinor: number;
  currentBookValueMinor: number;
  currency: string;
  vendorName: string | null;
  warrantyExpiryDate: string | null;
  amcStatus: string;
  status: string;
  serialNumber: string | null;
  notes: string | null;
}
