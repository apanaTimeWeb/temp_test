// RESPONSIBILITY: Shared domain record type for security-active-sessions.
export interface ActiveSessionRecord {
  readonly sessionId: string;
  readonly actorId: string;
  readonly ipAddress: string;
  readonly userAgent: string;
  readonly status: 'ACTIVE' | 'REVOKED';
  readonly createdAt: string;
}
