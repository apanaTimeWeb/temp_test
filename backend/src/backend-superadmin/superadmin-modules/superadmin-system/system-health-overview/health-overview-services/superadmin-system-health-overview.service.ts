// RESPONSIBILITY: Application service for system-health-overview (system health overview): orchestrates SuperadminSystemHealthOverviewReadRepository, ConfigService; owns no SQL (Rule 7).
// FLOW: SuperadminSystemHealthOverviewController -> SuperadminSystemHealthOverviewService -> SuperadminSystemHealthOverviewReadRepository | ConfigService

import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminSystemHealthOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.js';

/**
 * superadmin-system-health-overview.service implementation.
 */
@Injectable()
export class SuperadminSystemHealthOverviewService {
  constructor(
    @Optional() private readonly readRepository?: SuperadminSystemHealthOverviewReadRepository,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  /**
   * @description Executes getHealth operation.
   * @returns Promise resolving to the operation result.
   */
  async getHealth(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.system.health.view', 'SYSTEM.HEALTH.FORBIDDEN');
    const { postgresMaster, outboxLagEvents } = (await this.readRepository?.checkDatabaseHealth()) ?? {
      postgresMaster: 'DOWN' as const,
      outboxLagEvents: 0,
    };
    return {
      status: postgresMaster === 'UP' ? 'HEALTHY' : 'DEGRADED',
      postgresMaster,
      redisLeaseStore: this.configService?.get<string>('REDIS_ENABLED') === 'false' ? 'DISABLED' : 'UP',
      outboxLagEvents,
      checkedAt: new Date().toISOString(),
    };
  }
}
