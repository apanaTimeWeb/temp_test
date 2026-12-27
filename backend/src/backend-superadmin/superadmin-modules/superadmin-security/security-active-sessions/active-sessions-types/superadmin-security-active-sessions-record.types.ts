// RESPONSIBILITY: Shared domain record type and query/audit contracts for security-active-sessions.
// FLOW: SuperadminSecurityActiveSessionsReadRepository | SuperadminSecurityActiveSessionsService -> superadmin-security-active-sessions-record.types.ts

export interface ActiveSessionRecord {
  readonly sessionId: string;
  readonly actorId: string;
  readonly ipAddress: string;
  readonly userAgent: string;
  readonly status: 'ACTIVE' | 'REVOKED';
  readonly createdAt: string;
  readonly location?: string;
  readonly role?: string;
  readonly user?: string;
}

export type ActiveSessionScope = 'all' | 'superadmin' | 'library_admin';

export interface ActiveSessionPageQuery {
  readonly page: number;
  readonly limit: number;
  readonly scope: ActiveSessionScope;
  readonly search?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
}

export interface ActiveSessionPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface ActiveSessionScopeCounts {
  readonly all: number;
  readonly superadmin: number;
  readonly libraryAdmin: number;
}

export interface ActiveSessionAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
  readonly currentSessionId?: string;
}
