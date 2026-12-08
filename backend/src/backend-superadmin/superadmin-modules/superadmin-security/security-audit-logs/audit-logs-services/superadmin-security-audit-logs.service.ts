// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import type { SuperadminSecurityAuditLogItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';
import { mapSecurityAuditLogsResponse } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-mappers/superadmin-security-audit-logs-response.mapper.js';
import { SuperadminSecurityAuditLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-repositories/superadmin-security-audit-logs.repository.js';

export type SecurityAuditLogRecord = SuperadminSecurityAuditLogItemDto;

/**
 * superadmin-security-audit-logs.service implementation.
 */
@Injectable()
export class SuperadminSecurityAuditLogsService {
  private readonly store: SuperadminSecurityAuditLogsRepository;

  constructor(@Optional() repository?: SuperadminSecurityAuditLogsRepository) {
    this.store = repository ?? new SuperadminSecurityAuditLogsRepository();
  }

  seed(items: readonly SecurityAuditLogRecord[]): void {
    this.store.seed(items);
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    if (
      !actor?.actorId ||
      (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') ||
      !actor.permissions.includes('superadmin.security.audit_logs.view')
    ) {
      throw new ForbiddenException('SECURITY.AUDIT_LOGS.FORBIDDEN');
    }
    return mapSecurityAuditLogsResponse(this.store.findAll(), format);
  }
}
