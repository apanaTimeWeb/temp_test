// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-system-health-overview.service implementation.
 */
@Injectable()
export class SuperadminSystemHealthOverviewService {
  getHealth(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.system.health.view', 'SYSTEM.HEALTH.FORBIDDEN');
    return {
      status: 'HEALTHY',
      postgresMaster: 'UP',
      redisLeaseStore: 'UP',
      outboxLagEvents: 0,
      checkedAt: new Date().toISOString(),
    };
  }
}
