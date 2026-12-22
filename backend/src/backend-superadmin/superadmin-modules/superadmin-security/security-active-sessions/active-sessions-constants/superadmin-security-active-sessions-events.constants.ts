// RESPONSIBILITY: Local canonical 3-segment domain event names for security-active-sessions (Rule 50).
// FLOW: repositories/services -> superadmin-security-active-sessions-events.constants.ts

export const SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS = Object.freeze({
  SESSION_REVOKED: 'SECURITY.ACTIVE_SESSIONS.REVOKED',
  SESSIONS_REVOKED_ALL: 'SECURITY.ACTIVE_SESSIONS.REVOKE_ALL',
} as const);

export type SuperadminSecurityActiveSessionsEventName =
  (typeof SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS)[keyof typeof SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS];
