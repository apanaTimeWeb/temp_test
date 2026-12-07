import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import type { SuperadminSecurityAuditLogItemDto } from '../audit-logs-dto/superadmin-security-audit-logs-query.dto.ts';
import { mapSecurityAuditLogsResponse } from '../audit-logs-mappers/superadmin-security-audit-logs-response.mapper.ts';
import { SuperadminSecurityAuditLogsRepository } from '../audit-logs-repositories/superadmin-security-audit-logs.repository.ts';

export type SecurityAuditLogRecord = SuperadminSecurityAuditLogItemDto;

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
