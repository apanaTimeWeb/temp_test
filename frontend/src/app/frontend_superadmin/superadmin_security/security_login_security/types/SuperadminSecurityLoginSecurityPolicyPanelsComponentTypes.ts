// RESPONSIBILITY: Define compile-time types for security login security; types alone do not validate runtime payloads.
// FLOW: Feature source -> superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityPolicyPanelsComponentTypes.ts -> shared local type contract -> component/API/hook consumers.
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import type {
  LockedAccountRecord,
  SuperadminSecurityLoginRules,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes';

export interface SuperadminSecurityPolicyPanelsProps {
  activeTab: string;
  loginRegister: UseFormRegister<SuperadminSecurityLoginRules>;
  loginErrors: FieldErrors<SuperadminSecurityLoginRules>;
  watchedValues: SuperadminSecurityLoginRules;
  setPolicyValue: UseFormSetValue<SuperadminSecurityLoginRules>;
  saving?: boolean;
  handleSave: () => void;
  lockedAccounts: readonly LockedAccountRecord[];
  lockedTotal: number;
  lockedPage: number;
  lockedPageSize: number;
  onLockedPageChange: (nextZeroIndexed: number) => void;
  onLockedPageSizeChange: (nextSize: number) => void;
  unlockingId?: string | null;
  sendingRecoveryId?: string | null;
  onUnlockAccount: (id: string, email: string) => void;
  onSendRecoveryLink: (id: string, email: string) => void;
}
