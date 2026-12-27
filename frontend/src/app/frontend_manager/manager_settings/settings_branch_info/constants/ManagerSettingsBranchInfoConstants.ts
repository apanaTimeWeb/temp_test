import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';

export const DEFAULT_BRANCH_CURRENCY = 'INR (\u20B9)' as const;

export const EMPTY_BRANCH_INFO_DRAFT: ManagerSettingsBranchInfoDraft = {
  branchName: '',
  branchCode: '',
  address: '',
  phone: '',
  email: '',
  managerName: '',
  workingHours: '',
  weeklyHolidays: '',
  libraryLogo: '',
  establishmentDate: '',
  libraryType: '',
  totalSeatingCapacity: '',
  liveSeatsCount: null,
  totalFloors: '',
  totalShifts: '',
  liveShifts: [],
  timezone: '',
  currency: DEFAULT_BRANCH_CURRENCY,
  supportPhone: '',
  supportEmail: '',
  profileCreatedDate: '',
  lastUpdatedDate: '',
  wifiSsid: '',
  wifiPassword: '',
  wifiSecurity: 'WPA',
  wifiFrequency: '',
  wifiInstructions: '',
};
