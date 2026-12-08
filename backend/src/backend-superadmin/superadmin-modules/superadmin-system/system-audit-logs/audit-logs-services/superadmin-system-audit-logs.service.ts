// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-system-audit-logs.service implementation.
 */
@Injectable()
export class SuperadminSystemAuditLogsService {
  private logs: Array<{ id: string; actorId: string; action: string; occurredAt: string }> = [];

  seed(items: Array<{ id: string; actorId: string; action: string; occurredAt: string }>): void {
    this.logs = [...items];
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.system.audit_logs.view')) {
      throw new ForbiddenException('SYSTEM.AUDIT_LOGS.FORBIDDEN');
    }
    return { total: this.logs.length, items: this.logs };
  }
}
