// RESPONSIBILITY: Application service for system-audit-logs: delegates queries to SystemAuditLogsRepositoryPort and maps RAG chunks.
// FLOW: SuperadminSystemAuditLogsController -> SuperadminSystemAuditLogsService -> SystemAuditLogsRepositoryPort

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SYSTEM_AUDIT_LOGS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-constants/superadmin-system-audit-logs-constants.js';
import {
  SuperadminSystemAuditLogsRagMapper,
  type SystemAuditLogsRagResponse,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-mappers/superadmin-system-audit-logs-rag.mapper.js';
import type {
  SystemAuditLogPaginatedResult,
  SystemAuditLogQueryFilter,
  SystemAuditLogsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-types/superadmin-system-audit-logs-types.js';

export interface SystemAuditLogsListQuery extends SystemAuditLogQueryFilter {
  readonly format?: 'json' | 'rag' | string;
}

@Injectable()
export class SuperadminSystemAuditLogsService {
  constructor(private readonly repository: SystemAuditLogsRepositoryPort) {}

  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    query: SystemAuditLogsListQuery = {},
  ): Promise<SystemAuditLogPaginatedResult | SystemAuditLogsRagResponse> {
    assertSuperadminActor(actor, SUPERADMIN_SYSTEM_AUDIT_LOGS_PERMISSIONS.VIEW, 'SYSTEM.AUDIT_LOGS.FORBIDDEN');
    const result = await this.repository.listPaginated(query);
    if (query.format === 'rag') {
      return SuperadminSystemAuditLogsRagMapper.toRagResponse(result);
    }
    return result;
  }
}
