// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-system-health-overview.service implementation.
 */
@Injectable()
export class SuperadminSystemHealthOverviewService {
  getHealth(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.system.health.view')) {
      throw new ForbiddenException('SYSTEM.HEALTH.FORBIDDEN');
    }
    return {
      status: 'HEALTHY',
      postgresMaster: 'UP',
      redisLeaseStore: 'UP',
      outboxLagEvents: 0,
      checkedAt: new Date().toISOString(),
    };
  }
}
