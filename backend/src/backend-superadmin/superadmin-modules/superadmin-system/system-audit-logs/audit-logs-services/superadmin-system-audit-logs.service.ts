// RESPONSIBILITY: Application service for system-audit-logs (system audit logs): orchestrates SuperadminSystemAuditLogsStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSystemAuditLogsController -> SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsStoreRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminSystemAuditLogsRagMapper,
  type SystemAuditLogsRagResponse,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-mappers/superadmin-system-audit-logs-rag.mapper.js';
import {
  SuperadminSystemAuditLogsStoreRepository,
  type SystemAuditLogPaginatedResult,
  type SystemAuditLogQueryFilter,
  type SystemAuditLogRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-repositories/superadmin-system-audit-logs-store.repository.js';

export interface SystemAuditLogsListQuery extends SystemAuditLogQueryFilter {
  readonly format?: 'rag' | string;
}

/**
 * superadmin-system-audit-logs.service implementation.
 */
@Injectable()
export class SuperadminSystemAuditLogsService {
  constructor(
    @Optional()
    private readonly repository: SuperadminSystemAuditLogsStoreRepository = new SuperadminSystemAuditLogsStoreRepository(),
  ) {}

  /**
   * @description Seeds deterministic audit logs in test environments.
   */
  seed(items: SystemAuditLogRecord[]): void {
    this.repository.seed(items);
  }

  /**
   * @description Lists filtered/paginated system audit logs or returns RAG-formatted chunks when format='rag'.
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    query: SystemAuditLogsListQuery = {},
  ): Promise<SystemAuditLogPaginatedResult | SystemAuditLogsRagResponse> {
    assertSuperadminActor(actor, 'superadmin.system.audit_logs.view', 'SYSTEM.AUDIT_LOGS.FORBIDDEN');
    const result = await this.repository.listPaginated(query);
    if (query.format === 'rag') {
      return SuperadminSystemAuditLogsRagMapper.toRagResponse(result);
    }
    return result;
  }
}
