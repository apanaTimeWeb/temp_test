// RESPONSIBILITY: Define compile-time types for security password policy; types alone do not validate runtime payloads.
// FLOW: Feature source -> superadmin_security/security_password_policy/types/SuperadminSecurityPasswordPolicyPolicyPanelsComponentTypes.ts -> shared local type contract -> component/API/hook consumers.
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import type { SuperadminSecurityPasswordPolicy } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/types/SuperadminSecurityPasswordPolicyTypes';

export interface SuperadminSecurityPolicyPanelsProps {
  activeTab: string;
  passwordRegister: UseFormRegister<SuperadminSecurityPasswordPolicy>;
  passwordErrors: FieldErrors<SuperadminSecurityPasswordPolicy>;
  watchedValues: SuperadminSecurityPasswordPolicy;
  setPolicyValue: UseFormSetValue<SuperadminSecurityPasswordPolicy>;
  saving?: boolean;
  handleSave: () => void;
}
