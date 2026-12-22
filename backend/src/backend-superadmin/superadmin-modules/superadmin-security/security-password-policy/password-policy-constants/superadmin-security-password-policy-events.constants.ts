// RESPONSIBILITY: Canonical Rule 50 3-segment domain event names for security-password-policy.
// FLOW: helpers/manifest -> superadmin-security-password-policy-events.constants.ts

export const SUPERADMIN_SECURITY_PASSWORD_POLICY_EVENTS = {
  UPDATED: 'SECURITY.PASSWORD_POLICY.UPDATED',
} as const;

export type SuperadminSecurityPasswordPolicyEventName =
  (typeof SUPERADMIN_SECURITY_PASSWORD_POLICY_EVENTS)[keyof typeof SUPERADMIN_SECURITY_PASSWORD_POLICY_EVENTS];

export const PASSWORD_POLICY_OPERATION_TO_EVENT: Record<string, SuperadminSecurityPasswordPolicyEventName> = {
  PASSWORD_POLICY_UPDATED: SUPERADMIN_SECURITY_PASSWORD_POLICY_EVENTS.UPDATED,
};
