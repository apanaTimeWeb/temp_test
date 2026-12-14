// RESPONSIBILITY: Executes PostgreSQL health check and outbox lag queries for system-health-overview.
// FLOW: SuperadminSystemHealthOverviewService -> SuperadminSystemHealthOverviewReadRepository -> PostgreSQL (outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

@Injectable()
export class SuperadminSystemHealthOverviewReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Checks PostgreSQL connectivity, latency, active connections, DB size, and unpublished outbox event lag.
   */
  async checkDatabaseHealth(): Promise<{
    postgresMaster: 'UP' | 'DOWN';
    outboxLagEvents: number;
    dbLatencyMs: number;
    dbConnections: number;
    dbSizeMb: number;
  }> {
    let postgresMaster: 'UP' | 'DOWN' = 'DOWN';
    let outboxLagEvents = 0;
    let dbLatencyMs = 0;
    let dbConnections = 0;
    let dbSizeMb = 0;
    if (this.dataSource?.isInitialized) {
      try {
        const t0 = performance.now();
        await this.dataSource.query('SELECT 1');
        dbLatencyMs = Math.max(0.1, Math.round((performance.now() - t0) * 10) / 10);
        postgresMaster = 'UP';
        const rows = (await this.dataSource.query(
          `SELECT count(*)::int AS lag FROM public.outbox_events WHERE published_at IS NULL`,
        )) as Array<{ lag?: number }>;
        outboxLagEvents = Number(rows[0]?.lag ?? 0);
      } catch {
        // Keep detected status
      }
      if (postgresMaster === 'UP') {
        try {
          const stats = (await this.dataSource.query(
            `SELECT
              (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()) AS connections,
              round(pg_database_size(current_database()) / 1048576.0, 1)::float AS size_mb`,
          )) as Array<{ connections?: number; size_mb?: number }>;
          dbConnections = Number(stats[0]?.connections ?? 0);
          dbSizeMb = Number(stats[0]?.size_mb ?? 0);
        } catch {
          // pg_stat_activity / pg_database_size optional
        }
      }
    }
    return { postgresMaster, outboxLagEvents, dbLatencyMs, dbConnections, dbSizeMb };
  }

  /**
   * @description Persists an operational audit record in superadmin_security_audit_logs_records when DataSource is initialized.
   */
  async recordHealthOperationAsync(actorId: string, operation: string, resourceId: string): Promise<void> {
    if (!this.dataSource?.isInitialized) return;
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_security_audit_logs_records
           (id, actor_id, operation, resource_type, resource_id, occurred_at)
         VALUES ($1, $2, $3, 'SYSTEM_HEALTH', $4, NOW())
         ON CONFLICT (id) DO NOTHING`,
        [randomUUID(), actorId, operation, resourceId],
      );
    } catch {
      // Optional audit persistence should not break telemetry probe checks
    }
  }
}
