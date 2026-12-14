import type {
  ManagerProfileInfo,
  ManagerTwoFactorConfig,
} from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';

export const EMPTY_MANAGER_PROFILE: ManagerProfileInfo = {
  name: '',
  role: 'Library Branch Manager',
  email: '',
  phone: '',
  branchName: '',
  branchCode: '',
  accountCreated: '',
  lastPasswordChanged: '',
};

export const EMPTY_TWO_FACTOR_CONFIG: ManagerTwoFactorConfig = {
  enabled: false,
  secretKey: '',
  qrPayload: '',
  backupCodesRemaining: 0,
  lastVerified: undefined,
};
