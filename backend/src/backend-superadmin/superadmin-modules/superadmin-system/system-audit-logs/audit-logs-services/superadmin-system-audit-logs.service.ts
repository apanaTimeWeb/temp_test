// RESPONSIBILITY: Application service for system-audit-logs (system audit logs): orchestrates SuperadminSystemAuditLogsStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSystemAuditLogsController -> SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsStoreRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminSystemAuditLogsStoreRepository,
  type SystemAuditLogRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-repositories/superadmin-system-audit-logs-store.repository.js';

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
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: SystemAuditLogRecord[]): void {
    this.repository.seed(items);
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.system.audit_logs.view', 'SYSTEM.AUDIT_LOGS.FORBIDDEN');
    const items = await this.repository.list();
    return { total: items.length, items };
  }
}
