// RESPONSIBILITY: Transactional PostgreSQL write repository for data-archival-retention-policy (audit + outbox, no soft-delete resurrection).
// FLOW: SuperadminDataArchivalRetentionPolicyService -> SuperadminDataArchivalRetentionPolicyWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminDataArchivalRetentionPolicyConflictException,
  SuperadminDataArchivalRetentionPolicyInternalException,
  SuperadminDataArchivalRetentionPolicyNotFoundException,
  SuperadminDataArchivalRetentionPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';
import {
  type ArchiveRecordActionState,
  POLICY_SELECT_COLUMNS,
  type QueryRunnerExecutor,
  RECORD_ACTION_SELECT_COLUMNS,
  RULE_SELECT_COLUMNS,
  type RetentionPolicyRecord,
  type RetentionRuleRecord,
  hydrateRule,
  mapPolicyRow,
  normalizeUuidOrNull,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read-helpers.js';
import {
  getPgErrorCode,
  mapRecordActionRow,
  mapRuleRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-row-mappers.js';
import {
  type ArchivalSweepResult,
  executeArchivalSweepAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-sweep.helper.js';

/** Authoritative transactional write repository for retention policies, rules, and archive record actions. */
@Injectable()
export class SuperadminDataArchivalRetentionPolicyWriteRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) throw new SuperadminDataArchivalRetentionPolicyInternalException('PostgreSQL DataSource is not initialized for data archival retention policy');
    return this.dataSource;
  }
  private async runWithTransaction<T>(ds: DataSource, work: (executor: QueryRunnerExecutor) => Promise<T>): Promise<T> {
    if (typeof ds.transaction === 'function') return ds.transaction(async (m) => work(m as unknown as QueryRunnerExecutor));
    return work(ds as unknown as QueryRunnerExecutor);
  }

  private rethrowPersistenceError(error: unknown, fallbackMessage: string): never {
    if (
      error instanceof SuperadminDataArchivalRetentionPolicyInternalException ||
      error instanceof SuperadminDataArchivalRetentionPolicyNotFoundException ||
      error instanceof SuperadminDataArchivalRetentionPolicyConflictException ||
      error instanceof SuperadminDataArchivalRetentionPolicyValidationException
    ) throw error;
    const code = getPgErrorCode(error);
    if (code === '23505') throw new SuperadminDataArchivalRetentionPolicyConflictException('DATA_ARCHIVAL.DUPLICATE_RECORD');
    if (code === '22P02') throw new SuperadminDataArchivalRetentionPolicyValidationException('DATA_ARCHIVAL.INVALID_IDENTIFIER');
    throw new SuperadminDataArchivalRetentionPolicyInternalException(fallbackMessage);
  }

  private async writeAuditAndOutbox(
    executor: QueryRunnerExecutor,
    params: { actorId: string; operation: string; resourceType: string; resourceId: string | null; detail: string; payload: Record<string, unknown> },
  ): Promise<void> {
    const actorUuid = normalizeUuidOrNull(params.actorId);
    const resourceUuid = normalizeUuidOrNull(params.resourceId);
    await executor.query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, reason, detail, created_at)
       VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', $3, NOW(), 'SUCCESS', $4, $5::text, $6, $7, NOW())`,
      [randomUUID(), actorUuid, params.operation, params.resourceType, params.resourceId, params.detail, JSON.stringify(params.payload)],
    );
    await executor.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), params.operation, resourceUuid ?? randomUUID(), JSON.stringify(params.payload)],
    );
  }

  /** Persists global retention policy updates without resurrecting soft-deleted rows. */
  async savePolicyAsync(policy: RetentionPolicyRecord, actorId: string): Promise<RetentionPolicyRecord> {
    const ds = this.assertReady();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_data_archival_policies_records (id, archive_after_days, purge_after_days, legal_hold_enabled, updated_at)
           VALUES ('default', $1, $2, $3, NOW())
           ON CONFLICT (id) DO UPDATE SET archive_after_days = EXCLUDED.archive_after_days,
             purge_after_days = EXCLUDED.purge_after_days, legal_hold_enabled = EXCLUDED.legal_hold_enabled, updated_at = NOW()
           WHERE public.superadmin_data_archival_policies_records.deleted_at IS NULL
           RETURNING ${POLICY_SELECT_COLUMNS}`,
          [Number(policy.archiveAfterDays), Number(policy.purgeAfterDays), Boolean(policy.legalHoldEnabled)],
        )) as Array<Record<string, unknown>>;
        if (!rows[0]) throw new SuperadminDataArchivalRetentionPolicyNotFoundException('default');
        await this.writeAuditAndOutbox(executor, {
          actorId, operation: 'DATA_ARCHIVAL.POLICY.UPDATED', resourceType: 'RETENTION_POLICY',
          resourceId: 'default', detail: 'Updated global archival retention policy', payload: policy as unknown as Record<string, unknown>,
        });
        return mapPolicyRow(rows[0]);
      });
    } catch (error: unknown) {
      this.rethrowPersistenceError(error, 'Failed to persist retention policy in PostgreSQL');
    }
  }

  /** Persists a retention rule without resurrecting soft-deleted rows. */
  async saveRuleAsync(rule: RetentionRuleRecord, actorId: string): Promise<RetentionRuleRecord> {
    const ds = this.assertReady();
    const hydrated = hydrateRule(rule);
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_data_archival_policies_records (
             id, rule_id, entity_type, description, retention_period_days, post_retention_action,
             target_storage_tier, is_enabled, legal_hold_count, auto_purge_schedule,
             last_run_at, next_run_at, archive_after_days, purge_after_days, legal_hold_enabled, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
           ON CONFLICT (id) DO UPDATE SET rule_id = EXCLUDED.rule_id, entity_type = EXCLUDED.entity_type,
             description = EXCLUDED.description, retention_period_days = EXCLUDED.retention_period_days,
             post_retention_action = EXCLUDED.post_retention_action, target_storage_tier = EXCLUDED.target_storage_tier,
             is_enabled = EXCLUDED.is_enabled, legal_hold_count = EXCLUDED.legal_hold_count,
             auto_purge_schedule = EXCLUDED.auto_purge_schedule, last_run_at = EXCLUDED.last_run_at,
             next_run_at = EXCLUDED.next_run_at, archive_after_days = EXCLUDED.archive_after_days,
             purge_after_days = EXCLUDED.purge_after_days, legal_hold_enabled = EXCLUDED.legal_hold_enabled, updated_at = NOW()
           WHERE public.superadmin_data_archival_policies_records.deleted_at IS NULL
           RETURNING ${RULE_SELECT_COLUMNS}`,
          [
            `rule:${hydrated.id}`, hydrated.id, hydrated.entityType ?? null, hydrated.description ?? null,
            hydrated.retentionPeriodDays ?? null, hydrated.postRetentionAction ?? null, hydrated.targetStorageTier ?? null,
            hydrated.isEnabled ?? null, hydrated.legalHoldCount ?? null, hydrated.autoPurgeSchedule ?? null,
            hydrated.lastRunAt ?? null, hydrated.nextRunAt ?? null, Number(hydrated.archiveAfterDays),
            Number(hydrated.purgeAfterDays), Boolean(hydrated.legalHoldEnabled),
          ],
        )) as Array<Record<string, unknown>>;
        if (!rows[0]) throw new SuperadminDataArchivalRetentionPolicyNotFoundException(hydrated.id);
        await this.writeAuditAndOutbox(executor, {
          actorId, operation: 'DATA_ARCHIVAL.RULE.SAVED', resourceType: 'RETENTION_RULE',
          resourceId: hydrated.id, detail: `Saved retention rule ${hydrated.entityType ?? hydrated.id}`,
          payload: hydrated as unknown as Record<string, unknown>,
        });
        return hydrateRule(mapRuleRow(rows[0]));
      });
    } catch (error: unknown) {
      this.rethrowPersistenceError(error, 'Failed to persist retention rule in PostgreSQL');
    }
  }

  /** Persists unarchive or legal-hold actions without resurrecting soft-deleted rows. */
  async saveRecordActionAsync(action: ArchiveRecordActionState): Promise<ArchiveRecordActionState> {
    const ds = this.assertReady();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_data_archival_policies_records (id, record_id, status, legal_hold, reason, actor_id, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW())
           ON CONFLICT (id) DO UPDATE SET record_id = EXCLUDED.record_id, status = EXCLUDED.status,
             legal_hold = EXCLUDED.legal_hold, reason = EXCLUDED.reason, actor_id = EXCLUDED.actor_id, updated_at = NOW()
           WHERE public.superadmin_data_archival_policies_records.deleted_at IS NULL
           RETURNING ${RECORD_ACTION_SELECT_COLUMNS}`,
          [`record:${action.recordId}`, action.recordId, action.status ?? null, Boolean(action.legalHold), action.reason ?? null, action.actorId],
        )) as Array<Record<string, unknown>>;
        if (!rows[0]) throw new SuperadminDataArchivalRetentionPolicyNotFoundException(action.recordId);
        await this.writeAuditAndOutbox(executor, {
          actorId: action.actorId,
          operation: action.status === 'UNARCHIVED' ? 'DATA_ARCHIVAL.RECORD.UNARCHIVED' : 'DATA_ARCHIVAL.LEGAL_HOLD.UPDATED',
          resourceType: 'ARCHIVE_RECORD', resourceId: action.recordId,
          detail: action.reason || `Updated archive record action (${action.status ?? 'LEGAL_HOLD'})`,
          payload: action as unknown as Record<string, unknown>,
        });
        return mapRecordActionRow(rows[0]);
      });
    } catch (error: unknown) {
      this.rethrowPersistenceError(error, 'Failed to persist archive record action in PostgreSQL');
    }
  }

  /** Evaluates active retention rules and returns non-destructive eligible archival counts. */
  async runArchivalSweepAsync(actorId: string): Promise<ArchivalSweepResult> {
    const ds = this.assertReady();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const result = await executeArchivalSweepAsync(executor);
        await this.writeAuditAndOutbox(executor, {
          actorId, operation: 'DATA_ARCHIVAL.SWEEP.EXECUTED', resourceType: 'RETENTION_SWEEP',
          resourceId: null, detail: `Evaluated ${result.scannedRules} retention rules (${result.archivedRecords} eligible records)`,
          payload: result as unknown as Record<string, unknown>,
        });
        return result;
      });
    } catch (error: unknown) {
      this.rethrowPersistenceError(error, 'Failed to execute retention archival sweep in PostgreSQL');
    }
  }
}
