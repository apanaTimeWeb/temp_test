// RESPONSIBILITY: Domain contracts for manager branch info and Wi-Fi settings.
// FLOW: controllers | services | repositories | mappers -> manager-settings-branch-info.domain.ts

export interface ManagerBranchInfoShiftItem {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  capacity: number;
  active: boolean;
}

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
  weeklyHolidays?: string | null;
  totalCapacity: number;
  liveSeatsCount?: number | null;
  totalFloors: number;
  shiftsCount?: number | null;
  liveShifts?: ManagerBranchInfoShiftItem[];
  establishmentDate?: string | null;
  profileCreatedDate?: string | null;
  lastUpdatedDate?: string | null;
  timezone?: string | null;
  libraryType: string | null;
  supportPhone: string | null;
  supportEmail: string | null;
  wifiSsid: string | null;
  wifiPassword: string | null;
  hasWifiPassword?: boolean;
  wifiSecurity: string | null;
  wifiFrequency: string | null;
  wifiInstructions: string | null;
  status: string;
}

export interface ManagerBranchInfoWifiCredentialsDomain {
  branchId: string;
  wifiSsid: string | null;
  wifiPassword: string | null;
  wifiSecurity: string | null;
  wifiFrequency: string | null;
  wifiInstructions: string | null;
}
