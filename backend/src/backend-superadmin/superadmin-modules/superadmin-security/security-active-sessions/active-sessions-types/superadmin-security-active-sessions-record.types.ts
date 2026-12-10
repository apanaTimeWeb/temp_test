// RESPONSIBILITY: Shared domain record type for security-active-sessions.
// FLOW: SuperadminSecurityActiveSessionsReadRepository | SuperadminSecurityActiveSessionsService -> superadmin-security-active-sessions-record.types.ts

export interface ActiveSessionRecord {
  readonly sessionId: string;
  readonly actorId: string;
  readonly ipAddress: string;
  readonly userAgent: string;
  readonly status: 'ACTIVE' | 'REVOKED';
  readonly createdAt: string;
}
