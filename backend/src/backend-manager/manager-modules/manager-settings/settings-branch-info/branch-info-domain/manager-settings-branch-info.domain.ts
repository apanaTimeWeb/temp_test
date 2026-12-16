// RESPONSIBILITY: Domain contracts for manager branch info & Wi-Fi settings.
// FLOW: ManagerSettingsBranchInfoCommandController | ManagerSettingsBranchInfoQueryController | ManagerSettingsBranchInfoRepository | ManagerSettingsBranchInfoService -> manager-settings-branch-info.domain.ts

export interface ManagerBranchInfoDomain {
  id: string;
  branchId: string;
  branchName: string;
  branchCode: string;
  city: string;
  address: string | null;
  phone?: string | null;
  email?: string | null;
  libraryLogo?: string | null;
  managerName: string;
  timingLabel: string | null;
  workingHours?: string | null;
  totalCapacity: number;
  totalFloors: number;
  shiftsCount?: number | null;
  establishmentDate?: string | null;
  profileCreatedDate?: string | null;
  lastUpdatedDate?: string | null;
  libraryType: string | null;
  supportPhone: string | null;
  supportEmail: string | null;
  wifiSsid: string | null;
  wifiPassword: string | null;
  wifiSecurity: string | null;
  wifiFrequency: string | null;
  wifiInstructions: string | null;
  status: string;
}
