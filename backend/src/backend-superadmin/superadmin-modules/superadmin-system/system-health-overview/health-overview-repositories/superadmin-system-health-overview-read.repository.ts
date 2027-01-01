// RESPONSIBILITY: Fail-closed PostgreSQL repository for system-health-overview telemetry probes, state persistence, audit logs, and Rule 50 outbox events.
// FLOW: SuperadminSystemHealthOverviewService -> SuperadminSystemHealthOverviewReadRepository -> helpers -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-constants/superadmin-system-health-overview-constants.js';
import { SystemHealthOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-exceptions/superadmin-system-health-overview-exceptions.js';
import {
  UUID_REGEX,
  normalizeAuditMeta,
  resolveAuditableActorId,
  safeJsonParse,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.helpers.js';
import type {
  SystemHealthAuditMeta,
  SystemHealthDatabaseProbe,
  SystemHealthRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-types/superadmin-system-health-overview-types.js';

@Injectable()
export class SuperadminSystemHealthOverviewReadRepository implements SystemHealthRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertWritableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SystemHealthOverviewInternalException('System health data source is not initialized.');
  }

  async checkDatabaseHealth(): Promise<SystemHealthDatabaseProbe> {
    let postgresMaster: 'UP' | 'DOWN' = 'DOWN';
    let outboxLagEvents = 0;
    let outboxFailedEvents = 0;
    let outboxDeadLetterEvents = 0;
    let completedBackupsCount = 0;
    let lastBackupAt: string | null = null;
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
          `SELECT count(*) FILTER (WHERE published_at IS NULL AND status = 'PENDING')::int AS lag,
                  count(*) FILTER (WHERE status = 'FAILED')::int AS failed,
                  count(*) FILTER (WHERE status = 'DEAD_LETTER')::int AS dead_letter
           FROM public.outbox_events`,
        )) as Array<{ lag?: number; failed?: number; dead_letter?: number }>;
        outboxLagEvents = Number(rows[0]?.lag ?? 0);
        outboxFailedEvents = Number(rows[0]?.failed ?? 0);
        outboxDeadLetterEvents = Number(rows[0]?.dead_letter ?? 0);
      } catch {
        postgresMaster = 'DOWN';
      }

      if (postgresMaster === 'UP') {
        try {
          const stats = (await this.dataSource.query(
            `SELECT (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()) AS connections,
                    round(pg_database_size(current_database()) / 1048576.0, 1)::float AS size_mb`,
          )) as Array<{ connections?: number; size_mb?: number }>;
          dbConnections = Number(stats[0]?.connections ?? 0);
          dbSizeMb = Number(stats[0]?.size_mb ?? 0);
        } catch (err) {
          const code = (err as { code?: string; driverError?: { code?: string } })?.code ?? (err as { driverError?: { code?: string } })?.driverError?.code;
          if (code !== '42P01' && code !== '42501') process.stderr.write(`[SystemHealth] stats query error code=${code ?? 'unknown'}\n`);
        }
        try {
          const bkp = (await this.dataSource.query(`SELECT count(*)::int AS cnt, MAX(updated_at) AS last_at FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL AND COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'COMPLETED'`)) as Array<{ cnt?: number; last_at?: Date | string | null }>;
          completedBackupsCount = Number(bkp[0]?.cnt ?? 0);
          const lastRaw = bkp[0]?.last_at;
          lastBackupAt = lastRaw instanceof Date ? lastRaw.toISOString() : lastRaw ? String(lastRaw) : null;
        } catch (err) {
          const code = (err as { code?: string; driverError?: { code?: string } })?.code ?? (err as { driverError?: { code?: string } })?.driverError?.code;
          if (code !== '42P01') {
            process.stderr.write(`[SystemHealth] backup stats error code=${code ?? 'unknown'}\n`);
          }
        }
      }
    }

    return { postgresMaster, outboxLagEvents, outboxFailedEvents, outboxDeadLetterEvents, completedBackupsCount, lastBackupAt, dbLatencyMs, dbConnections, dbSizeMb };
  }

  async getStateAsync<T>(id: string): Promise<T | null> {
    if (!this.dataSource?.isInitialized) return null;
    try {
      if (id === 'deployments') {
        const rows = (await this.dataSource.query(
          `SELECT deployments FROM public.superadmin_system_health_overview_records
           WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
          [id],
        )) as Array<{ deployments: T | string | null }>;
        if (!rows[0] || rows[0].deployments == null) return null;
        return safeJsonParse<T>(rows[0].deployments);
      }

      const rows = (await this.dataSource.query(
        `SELECT api_rate_limiter, queue_workers, db_read_replica_router, webhook_egress, apm_distributed_tracing, maintenance_gate
         FROM public.superadmin_system_health_overview_records
         WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<Record<string, unknown>>;
      const row = rows[0];
      if (!row) return null;
      return {
        apiRateLimiter: Boolean(row.api_rate_limiter),
        queueWorkers: Boolean(row.queue_workers),
        dbReadReplicaRouter: Boolean(row.db_read_replica_router),
        webhookEgress: Boolean(row.webhook_egress),
        apmDistributedTracing: Boolean(row.apm_distributed_tracing),
        maintenanceGate: Boolean(row.maintenance_gate),
      } as T;
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } })?.code ?? (err as { driverError?: { code?: string } })?.driverError?.code;
      if (code === '42P01') return null;
      throw err;
    }
  }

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
        if (params.stateId === 'deployments' && params.statePayload !== undefined) {
          await tx.query(
            `INSERT INTO public.superadmin_system_health_overview_records (id, deployments, updated_at, deleted_at)
             VALUES ($1, $2::jsonb, NOW(), NULL)
             ON CONFLICT (id) DO UPDATE SET deployments = EXCLUDED.deployments, updated_at = NOW()
             WHERE public.superadmin_system_health_overview_records.deleted_at IS NULL`,
            [params.stateId, JSON.stringify(params.statePayload)],
          );
        } else if (params.stateId && params.statePayload !== undefined && typeof params.statePayload === 'object') {
          const ctrl = params.statePayload as Record<string, unknown>;
          await tx.query(
            `INSERT INTO public.superadmin_system_health_overview_records (
               id, api_rate_limiter, queue_workers, db_read_replica_router,
               webhook_egress, apm_distributed_tracing, maintenance_gate, updated_at, deleted_at
             ) VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(),NULL)
             ON CONFLICT (id) DO UPDATE SET
               api_rate_limiter=EXCLUDED.api_rate_limiter, queue_workers=EXCLUDED.queue_workers,
               db_read_replica_router=EXCLUDED.db_read_replica_router, webhook_egress=EXCLUDED.webhook_egress,
               apm_distributed_tracing=EXCLUDED.apm_distributed_tracing, maintenance_gate=EXCLUDED.maintenance_gate,
               updated_at=NOW()
             WHERE public.superadmin_system_health_overview_records.deleted_at IS NULL`,
            [
              params.stateId, ctrl.apiRateLimiter ?? true, ctrl.queueWorkers ?? true,
              ctrl.dbReadReplicaRouter ?? true, ctrl.webhookEgress ?? true,
              ctrl.apmDistributedTracing ?? true, ctrl.maintenanceGate ?? false,
            ],
          );
        }

        const auditableActorId = await resolveAuditableActorId(tx, params.auditMeta.actorId);
        const meta = normalizeAuditMeta(params.auditMeta);
        const eventType = params.operation === 'HEALTH_DIAGNOSTICS_RUN'
          ? SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_EVENTS.DIAGNOSTICS_EXECUTED
          : SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_EVENTS.ACTION_EXECUTED;

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES ($1::uuid,$2::uuid,$3,$4,CURRENT_TIMESTAMP,'SUCCESS','SYSTEM_HEALTH',$5::text,$6::uuid,$7::jsonb,$8::inet)`,
          [randomUUID(), auditableActorId, meta.actorRole, params.operation, params.resourceId, meta.requestId, JSON.stringify(params.auditDetail ?? { resourceId: params.resourceId }), meta.ipAddress],
        );

        if (params.operation !== 'HEALTH_DIAGNOSTICS_RUN') {
          const outboxAggregateId = UUID_REGEX.test(params.resourceId) ? params.resourceId : auditableActorId ?? randomUUID();
          await tx.query(
            `INSERT INTO public.outbox_events (
               id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
             ) VALUES ($1::uuid,$2::uuid,$3::text,$4::uuid,$5::jsonb,1,CURRENT_TIMESTAMP,0,'PENDING')`,
            [randomUUID(), randomUUID(), eventType, outboxAggregateId, JSON.stringify({ actorId: params.auditMeta.actorId, operation: params.operation, resourceId: params.resourceId, ...(params.auditDetail ?? {}) })],
          );
        }
      });
    } catch (err) {
      if (err instanceof SystemHealthOverviewInternalException) throw err;
      throw new SystemHealthOverviewInternalException(`Failed to persist system health operation ${params.operation}.`);
    }
  }
}
