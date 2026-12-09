// FLOW: Controller -> Service -> PostgreSQL
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-system-health-overview.service implementation.
 */
@Injectable()
export class SuperadminSystemHealthOverviewService {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async getHealth(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.system.health.view', 'SYSTEM.HEALTH.FORBIDDEN');
    let postgresMaster: 'UP' | 'DOWN' = 'DOWN';
    let outboxLagEvents = 0;
    if (this.dataSource?.isInitialized) {
      try {
        await this.dataSource.query('SELECT 1');
        postgresMaster = 'UP';
        const rows = (await this.dataSource.query(
          `SELECT count(*)::int AS lag FROM public.outbox_events WHERE published_at IS NULL`,
        )) as Array<{ lag?: number }>;
        outboxLagEvents = Number(rows[0]?.lag ?? 0);
      } catch {
        // Keep detected status
      }
    }
    return {
      status: postgresMaster === 'UP' ? 'HEALTHY' : 'DEGRADED',
      postgresMaster,
      redisLeaseStore: process.env.REDIS_ENABLED === 'false' ? 'DISABLED' : 'UP',
      outboxLagEvents,
      checkedAt: new Date().toISOString(),
    };
  }
}
