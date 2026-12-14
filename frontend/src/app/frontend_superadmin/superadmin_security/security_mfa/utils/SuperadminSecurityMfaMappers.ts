import type { MfaPolicyState } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';

export const INITIAL_MFA_POLICY: MfaPolicyState = {
  enabled: true,
  method: 'Authenticator App (Google/Authy)',
  enforceSuperadminsOnly: true,
  requireForAdmins: true,
  stepUpAuth: true,
  recoveryCodes: [],
};

export function mapMfaPolicyResponse(
  prev: MfaPolicyState,
  payloadObj: Record<string, unknown>,
): MfaPolicyState {
  const mapped: Partial<MfaPolicyState> & Record<string, unknown> = {
    ...(payloadObj as Partial<MfaPolicyState>),
  };
  if (typeof payloadObj.enforcedForSuperadmin === 'boolean') {
    mapped.enforceSuperadminsOnly = payloadObj.enforcedForSuperadmin;
    mapped.enabled = payloadObj.enforcedForSuperadmin;
  }
  if (typeof payloadObj.enforcedForLibraryAdmin === 'boolean') {
    mapped.requireForAdmins = payloadObj.enforcedForLibraryAdmin;
  }
  if (Array.isArray(payloadObj.allowedMethods) && payloadObj.allowedMethods.length > 0) {
    mapped.method = String(payloadObj.allowedMethods[0]);
  }
  return { ...prev, ...mapped };
}

export function buildMfaPolicyPayload(next: MfaPolicyState): Record<string, unknown> {
  const rawMethod = String(next.method || 'TOTP').toUpperCase();
  const allowedMethod = rawMethod.includes('SMS')
    ? 'SMS_OTP'
    : rawMethod.includes('EMAIL')
      ? 'EMAIL_OTP'
      : rawMethod.includes('WEBAUTHN')
        ? 'WEBAUTHN'
        : 'TOTP';
  return {
    enforcedForSuperadmin: Boolean(next.enforceSuperadminsOnly ?? next.enabled),
    enforcedForLibraryAdmin: Boolean(next.requireForAdmins ?? false),
    allowedMethods: [allowedMethod],
    graceLogins: 1,
  };
}

export function generateMfaRecoveryCodes(): string[] {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () => {
    const buf = new Uint32Array(4);
    globalThis.crypto.getRandomValues(buf);
    return Array.from(buf, (n) => chars[n % chars.length]).join('');
  };
  return Array.from({ length: 10 }, () => `${seg()}-${seg()}-${seg()}`);
}
