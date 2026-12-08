// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

export interface IntegrationDiagnosticLog {
  readonly id: string;
  readonly providerKey: string;
  readonly statusCode: number;
  readonly latencyMs: number;
  readonly occurredAt: string;
}

/**
 * superadmin-integrations-logs.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsLogsService {
  private logs: IntegrationDiagnosticLog[] = [];

  seed(items: readonly IntegrationDiagnosticLog[]): void {
    this.logs = [...items];
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.integrations.logs.view')) {
      throw new ForbiddenException('INTEGRATIONS.LOGS.FORBIDDEN');
    }
    return { total: this.logs.length, items: this.logs };
  }
}
