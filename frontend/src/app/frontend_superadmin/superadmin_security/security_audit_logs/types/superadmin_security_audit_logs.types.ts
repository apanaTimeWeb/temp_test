// RESPONSIBILITY: Domain contracts for superadmin_security/security_audit_logs.
// FLOW: api -> hooks -> components within security_audit_logs only.

export interface SecurityAuditLogRecord {
  id: string;
  actorId: string;
  operation: string;
  resourceType: string;
  resourceId: string;
  occurredAt: string;
}

export interface SecurityAuditLogsFilterParams {
  operation?: string;
  actorId?: string;
  page?: number;
  limit?: number;
}

export interface SecurityAuditLogsPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface SecurityAuditLogsPageData {
  total: number;
  items: SecurityAuditLogRecord[];
  meta?: SecurityAuditLogsPaginationMeta;
}
