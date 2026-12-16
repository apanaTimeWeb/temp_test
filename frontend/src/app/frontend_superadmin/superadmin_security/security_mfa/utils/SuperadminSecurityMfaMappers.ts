import type { MfaPolicyState } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';
import type {
  MfaMethodCode,
  MfaPolicyPayloadDto,
  MfaPolicyResponseDto,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaTypes';

export const METHOD_CODE_TO_LABEL: Record<MfaMethodCode, string> = {
  TOTP: 'Authenticator App (Google/Authy)',
  WEBAUTHN: 'Hardware Security Key (FIDO2/WebAuthn)',
  EMAIL_OTP: 'Email OTP',
  SMS_OTP: 'SMS OTP',
};

export const INITIAL_MFA_POLICY: MfaPolicyState = {
  enabled: true,
  method: METHOD_CODE_TO_LABEL.TOTP,
  enforceSuperadminsOnly: true,
  requireForAdmins: false,
  stepUpAuth: true,
  graceLogins: 2,
  recoveryCodesGenerated: false,
  recoveryCodes: [],
};

export function resolveMfaMethodCode(methodLabelOrCode: string): MfaMethodCode {
  const upper = String(methodLabelOrCode || 'TOTP').toUpperCase();
  if (upper.includes('SMS')) return 'SMS_OTP';
  if (upper.includes('EMAIL')) return 'EMAIL_OTP';
  if (upper.includes('WEBAUTHN') || upper.includes('FIDO2') || upper.includes('HARDWARE')) {
    return 'WEBAUTHN';
  }
  return 'TOTP';
}

export function mapMfaPolicyResponse(
  prev: MfaPolicyState,
  payloadObj: MfaPolicyResponseDto,
): MfaPolicyState {
  const primaryCode = payloadObj.allowedMethods[0] ?? 'TOTP';
  return {
    ...prev,
    enabled: payloadObj.enabled ?? payloadObj.enforcedForSuperadmin,
    enforceSuperadminsOnly: payloadObj.enforcedForSuperadmin,
    requireForAdmins: payloadObj.enforcedForLibraryAdmin,
    stepUpAuth: payloadObj.stepUpAuth,
    graceLogins: payloadObj.graceLogins,
    method: METHOD_CODE_TO_LABEL[primaryCode] ?? METHOD_CODE_TO_LABEL.TOTP,
  };
}

export function buildMfaPolicyPayload(next: MfaPolicyState): MfaPolicyPayloadDto {
  return {
    enabled: Boolean(next.enabled),
    enforcedForSuperadmin: Boolean(next.enforceSuperadminsOnly),
    enforcedForLibraryAdmin: Boolean(next.requireForAdmins),
    stepUpAuth: Boolean(next.stepUpAuth),
    allowedMethods: [resolveMfaMethodCode(next.method)],
    graceLogins: Math.min(5, Math.max(0, Math.trunc(next.graceLogins ?? 2))),
  };
}
