// RESPONSIBILITY: Canonical 3-segment domain event names for security-login-security (Rule 50).
// FLOW: repositories/services -> superadmin-security-login-security-events.constants.ts

export const SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS = Object.freeze({
  POLICY_UPDATED: 'SECURITY.LOGIN_SECURITY.UPDATED',
  ACCOUNT_UNLOCKED: 'SECURITY.LOGIN_SECURITY.ACCOUNT_UNLOCKED',
  RECOVERY_DISPATCHED: 'SECURITY.LOGIN_SECURITY.RECOVERY_DISPATCHED',
} as const);

export type SuperadminSecurityLoginSecurityEventName =
  (typeof SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS)[keyof typeof SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS];
