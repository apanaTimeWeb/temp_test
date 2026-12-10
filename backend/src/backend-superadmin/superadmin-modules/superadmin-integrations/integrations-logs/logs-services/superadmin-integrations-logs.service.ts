// RESPONSIBILITY: Application service for integrations-logs (integrations logs): orchestrates SuperadminIntegrationsLogsStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationsLogsController -> SuperadminIntegrationsLogsService -> SuperadminIntegrationsLogsStoreRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminIntegrationsLogsStoreRepository,
  type IntegrationDiagnosticLog,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-logs/logs-repositories/superadmin-integrations-logs-store.repository.js';

export type { IntegrationDiagnosticLog };

/**
 * superadmin-integrations-logs.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsLogsService {
  constructor(
    @Optional()
    private readonly repository: SuperadminIntegrationsLogsStoreRepository = new SuperadminIntegrationsLogsStoreRepository(),
  ) {}

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly IntegrationDiagnosticLog[]): void {
    this.repository.seed(items);
  }

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integrations.logs.view', 'INTEGRATIONS.LOGS.FORBIDDEN');
    const items = this.repository.list();
    return { total: items.length, items };
  }
}
