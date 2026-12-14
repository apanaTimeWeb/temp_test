// RESPONSIBILITY: Application service for security-audit-logs: orchestrates SuperadminSecurityAuditLogsRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityAuditLogsController -> SuperadminSecurityAuditLogsService -> SuperadminSecurityAuditLogsRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { mapSecurityAuditLogsResponse } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-mappers/superadmin-security-audit-logs-response.mapper.js';
import { SuperadminSecurityAuditLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-repositories/superadmin-security-audit-logs.repository.js';
import type {
  SuperadminSecurityAuditLogItemDto,
  SuperadminSecurityAuditLogsQueryDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';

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

  /**
   * @description Seeds security audit log records strictly for offline unit test harnesses.
   */
  seed(items: readonly SecurityAuditLogRecord[]): void {
    this.store.seed(items);
  }

  /**
   * @description Lists security audit logs with optional filtering, pagination, and JSON/RAG formatting.
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    formatOrQuery?: 'json' | 'rag' | Partial<SuperadminSecurityAuditLogsQueryDto>,
  ) {
    assertSuperadminActor(actor, 'superadmin.security.audit_logs.view', 'SECURITY.AUDIT_LOGS.FORBIDDEN');

    const query: Partial<SuperadminSecurityAuditLogsQueryDto> =
      typeof formatOrQuery === 'string' ? { format: formatOrQuery } : (formatOrQuery ?? {});

    const { total, items } = await this.store.findByFilterAsync({
      operation: query.operation,
      actorId: query.actorId,
      page: query.page,
      limit: query.limit,
    });
    return mapSecurityAuditLogsResponse(items, query.format, total);
  }
}
