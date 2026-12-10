// RESPONSIBILITY: Application service for security-audit-logs (security audit logs): orchestrates SuperadminSecurityAuditLogsRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityAuditLogsController -> SuperadminSecurityAuditLogsService -> SuperadminSecurityAuditLogsRepository

import { ForbiddenException, Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { mapSecurityAuditLogsResponse } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-mappers/superadmin-security-audit-logs-response.mapper.js';
import { SuperadminSecurityAuditLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-repositories/superadmin-security-audit-logs.repository.js';

import type { SuperadminSecurityAuditLogItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';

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
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly SecurityAuditLogRecord[]): void {
    this.store.seed(items);
  }

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    assertSuperadminActor(actor, 'superadmin.security.audit_logs.view', 'SECURITY.AUDIT_LOGS.FORBIDDEN');
    return mapSecurityAuditLogsResponse(this.store.findAll(), format);
  }
}
