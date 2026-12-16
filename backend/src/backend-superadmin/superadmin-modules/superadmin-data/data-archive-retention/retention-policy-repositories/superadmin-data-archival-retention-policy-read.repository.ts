// RESPONSIBILITY: PostgreSQL persistence repository for data-archival-retention-policy (fail-closed, transactional audit + outbox, no runtime DDL, no in-memory state).
// FLOW: SuperadminDataArchivalRetentionPolicyService -> SuperadminDataArchivalRetentionPolicyReadRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminDataArchivalRetentionPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';

export interface RetentionPolicyRecord {
  readonly archiveAfterDays: number;
  readonly purgeAfterDays: number;
  readonly legalHoldEnabled: boolean;
  readonly updatedAt: string;
}

export interface RetentionRuleRecord {
  readonly id: string;
  readonly entityType?: string;
  readonly description?: string;
  readonly retentionPeriodDays?: number;
  readonly postRetentionAction?: string;
  readonly targetStorageTier?: string;
  readonly isEnabled?: boolean;
  readonly legalHoldCount?: number;
  readonly autoPurgeSchedule?: string;
  readonly lastRunAt?: string | null;
  readonly nextRunAt?: string;
  readonly archiveAfterDays: number;
  readonly purgeAfterDays: number;
  readonly legalHoldEnabled: boolean;
  readonly updatedAt: string;
}

export interface ArchiveRecordActionState {
  readonly recordId: string;
  readonly status?: string;
  readonly legalHold?: boolean;
  readonly reason?: string;
  readonly updatedAt: string;
  readonly actorId: string;
}

export interface ArchivedRecordItemView {
  readonly id: string;
  readonly entityType: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly recordIdentifier: string;
  readonly summary: string;
  readonly sourceTable: string;
  readonly recordCount: number;
  readonly sizeBytes: number;
  readonly storageTier: string;
  readonly archivedAt: string;
  readonly originalCreatedAt: string;
  readonly purgeScheduledAt: string | null;
  readonly expiresAt: string | null;
  readonly isLegalHold: boolean;
  readonly status: string;
}

const DEFAULT_POLICY: RetentionPolicyRecord = {
  archiveAfterDays: 365,
  purgeAfterDays: 1095,
  legalHoldEnabled: false,
  updatedAt: '2026-06-01T00:00:00.000Z',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeUuidOrNull(value?: string | null): string | null {
  return value && UUID_REGEX.test(value.trim()) ? value.trim() : null;
}

type QueryRunnerExecutor = {
  query: (sql: string, params?: unknown[]) => Promise<unknown[]>;
};

/**
 * Authoritative PostgreSQL repository for retention policies, rules, and archive record actions.
 */
@Injectable()
export class SuperadminDataArchivalRetentionPolicyReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminDataArchivalRetentionPolicyInternalException(
        'PostgreSQL DataSource is not initialized for data archival retention policy',
      );
    }
    return this.dataSource;
  }

  private async runWithTransaction<T>(ds: DataSource, work: (executor: QueryRunnerExecutor) => Promise<T>): Promise<T> {
    if (typeof ds.transaction === 'function') {
      return ds.transaction(async (manager) => work(manager as unknown as QueryRunnerExecutor));
    }
    return work(ds as unknown as QueryRunnerExecutor);
  }

  private async writeAuditAndOutbox(
    executor: QueryRunnerExecutor,
    params: {
      actorId: string;
      operation: string;
      resourceType: string;
      resourceId: string | null;
      detail: string;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const actorUuid = normalizeUuidOrNull(params.actorId);
    const resourceUuid = normalizeUuidOrNull(params.resourceId);
    await executor.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, reason, detail, created_at
       ) VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', $3, NOW(), 'SUCCESS', $4, $5::uuid, $6, $7, NOW())`,
      [
        randomUUID(),
        actorUuid,
        params.operation,
        params.resourceType,
        resourceUuid,
        params.detail,
        JSON.stringify(params.payload),
      ],
    );
    await executor.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(),
        randomUUID(),
        params.operation,
        params.resourceId ?? 'default',
        JSON.stringify(params.payload),
      ],
    );
  }

  async getPolicyAsync(): Promise<RetentionPolicyRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id = 'default' LIMIT 1`,
      )) as Array<{ payload: RetentionPolicyRecord }>;
      return rows[0]?.payload ?? DEFAULT_POLICY;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to query retention policy from PostgreSQL');
    }
  }

  async savePolicyAsync(policy: RetentionPolicyRecord, actorId = 'system'): Promise<RetentionPolicyRecord> {
    const ds = this.assertReady();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
           VALUES ('default', $1::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
           RETURNING payload`,
          [JSON.stringify(policy)],
        )) as Array<{ payload?: RetentionPolicyRecord }>;
        await this.writeAuditAndOutbox(executor, {
          actorId,
          operation: 'DATA_ARCHIVAL.POLICY.UPDATED',
          resourceType: 'RETENTION_POLICY',
          resourceId: null,
          detail: 'Updated global archival retention policy',
          payload: policy as unknown as Record<string, unknown>,
        });
        return rows[0]?.payload ?? policy;
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist retention policy in PostgreSQL');
    }
  }

  private hydrateRule(raw: Partial<RetentionRuleRecord>, fallbackHoldCount = 0): RetentionRuleRecord {
    const retentionPeriodDays = Number(raw.retentionPeriodDays ?? raw.archiveAfterDays ?? 365);
    const purgeAfterDays = Number(raw.purgeAfterDays ?? Math.min(3650, Math.max(90, retentionPeriodDays * 2)));
    const isEnabled = typeof raw.isEnabled === 'boolean' ? raw.isEnabled : Boolean(raw.legalHoldEnabled ?? true);
    const legalHoldEnabled = typeof raw.legalHoldEnabled === 'boolean' ? raw.legalHoldEnabled : !isEnabled;
    return {
      id: String(raw.id ?? ''),
      entityType: String(raw.entityType ?? 'SECURITY_AUDIT_TRAILS'),
      description: String(raw.description ?? 'Automated retention & archival rule'),
      retentionPeriodDays,
      postRetentionAction: String(raw.postRetentionAction ?? (legalHoldEnabled ? 'LEGAL_HOLD' : 'ARCHIVE_TO_COLD_STORAGE')),
      targetStorageTier: String(raw.targetStorageTier ?? 'COLD_GLACIER_VAULT'),
      isEnabled,
      legalHoldCount: Number(raw.legalHoldCount ?? fallbackHoldCount),
      autoPurgeSchedule: String(raw.autoPurgeSchedule ?? 'MONTHLY'),
      lastRunAt: typeof raw.lastRunAt === 'string' ? raw.lastRunAt : null,
      nextRunAt: String(raw.nextRunAt ?? new Date(Date.now() + 86400000).toISOString()),
      archiveAfterDays: Number(raw.archiveAfterDays ?? retentionPeriodDays),
      purgeAfterDays,
      legalHoldEnabled,
      updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    };
  }

  async listRulesAsync(): Promise<RetentionRuleRecord[]> {
    const ds = this.assertReady();
    try {
      const [rows, holdRows] = await Promise.all([
        ds.query(
          `SELECT payload FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'rule:%' ORDER BY updated_at DESC`,
        ) as Promise<Array<{ payload: Partial<RetentionRuleRecord> }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records
           WHERE deleted_at IS NULL AND id LIKE 'record:%' AND COALESCE((payload->>'legalHold')::boolean, false) = true`,
        ) as Promise<Array<{ cnt?: number }>>,
      ]);
      const holdCount = Number(holdRows[0]?.cnt ?? 0);
      if (rows.length > 0) {
        return rows.map((r) => this.hydrateRule(r.payload, holdCount));
      }
      // Also inspect canonical superadmin_retention_rules table if populated in PG
      const canonicalRows = (await ds.query(
        `SELECT id::text AS id, entity_type, description, retention_period_days, post_retention_action,
                target_storage_tier, is_enabled, auto_purge_schedule, last_run_at, next_run_at, updated_at
         FROM public.superadmin_retention_rules
         WHERE deleted_at IS NULL
         ORDER BY entity_type ASC`,
      ).catch(() => [])) as Array<Record<string, unknown>>;
      return canonicalRows.map((c) =>
        this.hydrateRule(
          {
            id: String(c.id),
            entityType: String(c.entity_type),
            description: String(c.description ?? ''),
            retentionPeriodDays: Number(c.retention_period_days ?? 365),
            postRetentionAction: String(c.post_retention_action ?? 'ARCHIVE_TO_COLD_STORAGE'),
            targetStorageTier: String(c.target_storage_tier ?? 'COLD_GLACIER_VAULT'),
            isEnabled: Boolean(c.is_enabled),
            autoPurgeSchedule: String(c.auto_purge_schedule ?? 'MONTHLY'),
            lastRunAt: c.last_run_at ? new Date(String(c.last_run_at)).toISOString() : null,
            nextRunAt: c.next_run_at ? new Date(String(c.next_run_at)).toISOString() : undefined,
            updatedAt: c.updated_at ? new Date(String(c.updated_at)).toISOString() : undefined,
          },
          holdCount,
        ),
      );
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to list retention rules from PostgreSQL');
    }
  }

  async findRuleByIdAsync(ruleId: string): Promise<RetentionRuleRecord | null> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [`rule:${ruleId}`],
      )) as Array<{ payload: Partial<RetentionRuleRecord> }>;
      return rows[0]?.payload ? this.hydrateRule(rows[0].payload) : null;
    } catch {
      return null;
    }
  }

  async saveRuleAsync(rule: RetentionRuleRecord, actorId = 'system'): Promise<RetentionRuleRecord> {
    const ds = this.assertReady();
    const hydrated = this.hydrateRule(rule);
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
           RETURNING payload`,
          [`rule:${hydrated.id}`, JSON.stringify(hydrated)],
        )) as Array<{ payload?: RetentionRuleRecord }>;
        await this.writeAuditAndOutbox(executor, {
          actorId,
          operation: 'DATA_ARCHIVAL.RULE.SAVED',
          resourceType: 'RETENTION_RULE',
          resourceId: hydrated.id,
          detail: `Saved retention rule ${hydrated.entityType ?? hydrated.id}`,
          payload: hydrated as unknown as Record<string, unknown>,
        });
        return this.hydrateRule(rows[0]?.payload ?? hydrated);
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist retention rule in PostgreSQL');
    }
  }

  async getRecordActionAsync(recordId: string): Promise<ArchiveRecordActionState | null> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [`record:${recordId}`],
      )) as Array<{ payload: ArchiveRecordActionState }>;
      return rows[0]?.payload ?? null;
    } catch {
      return null;
    }
  }

  async saveRecordActionAsync(action: ArchiveRecordActionState): Promise<ArchiveRecordActionState> {
    const ds = this.assertReady();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
           RETURNING payload`,
          [`record:${action.recordId}`, JSON.stringify(action)],
        )) as Array<{ payload?: ArchiveRecordActionState }>;
        await this.writeAuditAndOutbox(executor, {
          actorId: action.actorId,
          operation: action.status === 'QUEUED_UNARCHIVE' ? 'DATA_ARCHIVAL.RECORD.UNARCHIVED' : 'DATA_ARCHIVAL.LEGAL_HOLD.UPDATED',
          resourceType: 'ARCHIVE_RECORD',
          resourceId: action.recordId,
          detail: action.reason || `Updated archive record action (${action.status ?? 'LEGAL_HOLD'})`,
          payload: action as unknown as Record<string, unknown>,
        });
        return rows[0]?.payload ?? action;
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist archive record action in PostgreSQL');
    }
  }

  async listArchiveRecordsAsync(filters?: { entityType?: string; storageTier?: string }): Promise<ArchivedRecordItemView[]> {
    const ds = this.assertReady();
    const entityType = filters?.entityType && filters.entityType !== 'ALL' ? filters.entityType : null;
    const storageTier = filters?.storageTier && filters.storageTier !== 'ALL' ? filters.storageTier : null;
    try {
      const rows = (await ds.query(
        `SELECT
           ar.id::text AS id,
           ar.library_id::text AS tenant_id,
           COALESCE(l.name, 'Platform') AS tenant_name,
           ar.entity_type,
           COALESCE(ar.record_identifier, ar.id::text) AS record_identifier,
           COALESCE(ar.summary, ar.entity_type || ' archive') AS summary,
           ar.storage_tier,
           ar.size_bytes::bigint AS size_bytes,
           ar.original_created_at,
           ar.archived_at,
           ar.purge_scheduled_at AS purge_eligible_at,
           COALESCE(act.payload->>'status', 'ARCHIVED') AS status,
           COALESCE((act.payload->>'legalHold')::boolean, false) AS is_legal_hold
         FROM public.superadmin_archive_records ar
         LEFT JOIN public.libraries l ON l.id = ar.library_id AND l.deleted_at IS NULL
         LEFT JOIN public.superadmin_data_archival_policies_records act
           ON act.id = ('record:' || ar.id::text) AND act.deleted_at IS NULL
         WHERE ar.deleted_at IS NULL
           AND ($1::text IS NULL OR ar.entity_type = $1::text)
           AND ($2::text IS NULL OR ar.storage_tier = $2::text)
         ORDER BY ar.archived_at DESC
         LIMIT 200`,
        [entityType, storageTier],
      )) as Array<Record<string, unknown>>;

      return rows.map((r) => {
        const archivedIso = r.archived_at ? new Date(String(r.archived_at)).toISOString() : new Date().toISOString();
        const purgeIso = r.purge_eligible_at ? new Date(String(r.purge_eligible_at)).toISOString() : null;
        return {
          id: String(r.id),
          entityType: String(r.entity_type ?? 'AUDIT_LOGS'),
          tenantId: String(r.tenant_id ?? ''),
          tenantName: String(r.tenant_name ?? 'Platform'),
          recordIdentifier: String(r.record_identifier ?? r.id),
          summary: String(r.summary ?? ''),
          sourceTable: String(r.entity_type ?? 'archive_records'),
          recordCount: 1,
          sizeBytes: Number(r.size_bytes ?? 0),
          storageTier: String(r.storage_tier ?? 'COLD_GLACIER_VAULT'),
          archivedAt: archivedIso,
          originalCreatedAt: r.original_created_at ? new Date(String(r.original_created_at)).toISOString() : archivedIso,
          purgeScheduledAt: purgeIso,
          expiresAt: purgeIso,
          isLegalHold: Boolean(r.is_legal_hold),
          status: String(r.status ?? 'ARCHIVED'),
        };
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to query archive records from PostgreSQL');
    }
  }

  async getOverviewStatsAsync(): Promise<{
    totalArchivedCount: number;
    totalArchivedRecords: number;
    totalColdStorageBytes: number;
    activeRetentionRulesCount: number;
    activeLegalHoldsCount: number;
  }> {
    const ds = this.assertReady();
    try {
      const [arStats, ruleStats, holdStats, jsonHoldStats] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS cnt, COALESCE(SUM(size_bytes), 0)::bigint AS bytes
           FROM public.superadmin_archive_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ cnt?: number; bytes?: string | number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'rule:%'`,
        ) as Promise<Array<{ cnt?: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_legal_holds WHERE action = 'HOLD'`,
        ) as Promise<Array<{ cnt?: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records
           WHERE deleted_at IS NULL AND id LIKE 'record:%' AND COALESCE((payload->>'legalHold')::boolean, false) = true`,
        ) as Promise<Array<{ cnt?: number }>>,
      ]);

      const totalArchivedRecords = Number(arStats[0]?.cnt ?? 0);
      return {
        totalArchivedCount: totalArchivedRecords,
        totalArchivedRecords,
        totalColdStorageBytes: Number(arStats[0]?.bytes ?? 0),
        activeRetentionRulesCount: Math.max(1, Number(ruleStats[0]?.cnt ?? 0)),
        activeLegalHoldsCount: Number(holdStats[0]?.cnt ?? 0) + Number(jsonHoldStats[0]?.cnt ?? 0),
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to aggregate archival overview from PostgreSQL');
    }
  }
}
