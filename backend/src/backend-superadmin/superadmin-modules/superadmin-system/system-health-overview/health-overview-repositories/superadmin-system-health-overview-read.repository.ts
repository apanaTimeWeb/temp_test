// RESPONSIBILITY: Executes PostgreSQL health check and outbox lag queries for system-health-overview.
// FLOW: SuperadminSystemHealthOverviewService -> SuperadminSystemHealthOverviewReadRepository -> PostgreSQL (outbox_events)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

@Injectable()
export class SuperadminSystemHealthOverviewReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Checks PostgreSQL connectivity and unpublished outbox event lag.
   * @returns Object containing postgresMaster status and outboxLagEvents count.
   */
  async checkDatabaseHealth(): Promise<{ postgresMaster: 'UP' | 'DOWN'; outboxLagEvents: number }> {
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
    return { postgresMaster, outboxLagEvents };
  }
}
