// RESPONSIBILITY: Owner-local TypeScript types for security-audit-logs.
// FLOW: repositories/services/mappers -> superadmin-security-audit-logs-types.ts

export interface SecurityAuditLogFilter {
  readonly operation?: string;
  readonly actorId?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface SecurityAuditActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}
