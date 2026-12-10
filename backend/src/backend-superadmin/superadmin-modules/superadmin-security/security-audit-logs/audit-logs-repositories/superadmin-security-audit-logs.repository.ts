// RESPONSIBILITY: Persistence layer for security-audit-logs (security audit logs): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminSecurityAuditLogsService -> SuperadminSecurityAuditLogsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import type { SuperadminSecurityAuditLogItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';

/**
 * superadmin-security-audit-logs.repository implementation.
 */
@Injectable()
export class SuperadminSecurityAuditLogsRepository {
  private logs: SuperadminSecurityAuditLogItemDto[] = [];

  seed(items: readonly SuperadminSecurityAuditLogItemDto[]): void {
    this.logs = [...items];
  }

  findAll(): readonly SuperadminSecurityAuditLogItemDto[] {
    return [...this.logs];
  }
}
