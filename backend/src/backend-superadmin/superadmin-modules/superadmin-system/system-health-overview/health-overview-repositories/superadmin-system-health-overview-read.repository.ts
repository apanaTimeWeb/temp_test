// RESPONSIBILITY: Fail-closed PostgreSQL repository for system-health-overview telemetry probes, state persistence, audit logs, and outbox events.
// FLOW: SuperadminSystemHealthOverviewService -> SuperadminSystemHealthOverviewReadRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SystemHealthOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-exceptions/superadmin-system-health-overview-exceptions.js';
import type {
  SystemHealthAuditMeta,
  SystemHealthDatabaseProbe,
  SystemHealthRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-types/superadmin-system-health-overview-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(meta: SystemHealthAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%')
      ? ipCandidate
      : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSystemHealthOverviewReadRepository implements SystemHealthRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertWritableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SystemHealthOverviewInternalException(
      'System health data source is not initialized.',
    );
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  /**
   * @description Probes PostgreSQL connectivity, latency, active connections, DB size, and outbox lag.
   * Returns DOWN gracefully on probe failure so /health-overview can surface DEGRADED telemetry.
   */
  async checkDatabaseHealth(): Promise<SystemHealthDatabaseProbe> {
    let postgresMaster: 'UP' | 'DOWN' = 'DOWN';
    let outboxLagEvents = 0;
    let outboxFailedEvents = 0;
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
          `SELECT
             count(*) FILTER (WHERE published_at IS NULL)::int AS lag,
             count(*) FILTER (WHERE status = 'FAILED')::int AS failed
           FROM public.outbox_events`,
        )) as Array<{ lag?: number; failed?: number }>;
        outboxLagEvents = Number(rows[0]?.lag ?? 0);
        outboxFailedEvents = Number(rows[0]?.failed ?? 0);
      } catch {
        postgresMaster = 'DOWN';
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

    return {
      postgresMaster,
      outboxLagEvents,
      outboxFailedEvents,
      dbLatencyMs,
      dbConnections,
      dbSizeMb,
    };
  }

  async getStateAsync<T>(id: string): Promise<T | null> {
    if (!this.dataSource?.isInitialized) {
      return null;
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload
         FROM public.superadmin_system_health_overview_records
         WHERE deleted_at IS NULL AND id = $1
         LIMIT 1`,
        [id],
      )) as Array<{ payload: T }>;
      return rows[0]?.payload ?? null;
    } catch {
      return null;
    }
  }

  /**
   * @description Atomically persists optional system health state (runtime flags / deployments),
   * platform audit log entry, and outbox event in PostgreSQL.
   */
  async recordAndPersistAsync(params: {
    stateId?: string;
    statePayload?: unknown;
    operation: string;
    resourceId: string;
    auditMeta: SystemHealthAuditMeta;
    auditDetail?: Record<string, unknown>;
  }): Promise<void> {
    const ds = this.assertWritableSource();
    try {
      await ds.transaction(async (tx) => {
        if (params.stateId && params.statePayload !== undefined) {
          await tx.query(
            `INSERT INTO public.superadmin_system_health_overview_records (id, payload, updated_at, deleted_at)
             VALUES ($1, $2::jsonb, NOW(), NULL)
             ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
            [params.stateId, JSON.stringify(params.statePayload)],
          );
        }

        const auditableActorId = await this.resolveAuditableActorId(tx, params.auditMeta.actorId);
        const normalizedMeta = normalizeAuditMeta(params.auditMeta);

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
             'SYSTEM_HEALTH', $5, $6::uuid, $7::jsonb, $8::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            params.operation,
            params.resourceId,
            normalizedMeta.requestId,
            JSON.stringify(params.auditDetail ?? { resourceId: params.resourceId }),
            normalizedMeta.ipAddress,
          ],
        );

        const outboxAggregateId = UUID_REGEX.test(params.resourceId)
          ? params.resourceId
          : auditableActorId ?? randomUUID();

        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            `superadmin.system.health.${params.operation.toLowerCase()}`,
            outboxAggregateId,
            JSON.stringify({
              actorId: params.auditMeta.actorId,
              operation: params.operation,
              resourceId: params.resourceId,
              ...(params.auditDetail ?? {}),
            }),
          ],
        );
      });
    } catch (err) {
      if (err instanceof SystemHealthOverviewInternalException) throw err;
      throw new SystemHealthOverviewInternalException(
        `Failed to persist system health operation ${params.operation}.`,
      );
    }
  }
}
