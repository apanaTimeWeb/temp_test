// RESPONSIBILITY: Domain contracts for manager branch info & Wi-Fi settings.
// FLOW: ManagerSettingsBranchInfoCommandController | ManagerSettingsBranchInfoQueryController | ManagerSettingsBranchInfoRepository | ManagerSettingsBranchInfoService -> manager-settings-branch-info.domain.ts

export interface ManagerBranchInfoDomain {
  id: string;
  branchId: string;
  branchName: string;
  branchCode: string;
  city: string;
  address: string | null;
  managerName: string;
  timingLabel: string | null;
  totalCapacity: number;
  totalFloors: number;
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
