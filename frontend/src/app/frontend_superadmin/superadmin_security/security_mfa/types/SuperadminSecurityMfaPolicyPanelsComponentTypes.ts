// RESPONSIBILITY: Define compile-time types for security mfa; types alone do not validate runtime payloads.
// FLOW: Feature source -> superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes.ts -> shared local type contract -> component/API/hook consumers.
import type { MfaEnrollmentAccount } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaTypes';

export type { MfaEnrollmentAccount };

export interface MfaPolicyState {
  enabled: boolean;
  method: string;
  enforceSuperadminsOnly: boolean;
  requireForAdmins: boolean;
  stepUpAuth: boolean;
  graceLogins: number;
  recoveryCodesGenerated: boolean;
  recoveryCodes: string[];
}

export interface SuperadminSecurityPolicyPanelsProps {
  activeTab: string;
  twoFA: MfaPolicyState;
  saving?: boolean;
  regeneratingCodes?: boolean;
  onToggleMfa: (enabled: boolean) => void;
  onSelectMethod: (method: string) => void;
  onToggleEnforceSuperadmin: (enforce: boolean) => void;
  onToggleRequireAdmins: (require: boolean) => void;
  onToggleStepUp: (stepUp: boolean) => void;
  onGenerateRecoveryCodes: () => void;
  enrollmentAccounts: readonly MfaEnrollmentAccount[];
  enrollmentTotal: number;
  enrollmentPage: number;
  enrollmentPageSize: number;
  enrollmentSearch: string;
  enrollmentRole: 'All' | 'SuperAdmin' | 'Admin';
  testingAccountId?: string | null;
  onEnrollmentSearchChange: (value: string) => void;
  onEnrollmentRoleChange: (role: 'All' | 'SuperAdmin' | 'Admin') => void;
  onEnrollmentPageChange: (nextZeroIndexed: number) => void;
  onEnrollmentPageSizeChange: (nextSize: number) => void;
  onTestAuth: (id: string) => void;
  handleSave: () => void;
}
