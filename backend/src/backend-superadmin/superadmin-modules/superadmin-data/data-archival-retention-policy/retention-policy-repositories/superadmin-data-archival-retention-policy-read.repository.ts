// RESPONSIBILITY: PostgreSQL persistence repository for data-archival-retention-policy (fail-closed, no runtime DDL, no in-memory state).
// FLOW: SuperadminDataArchivalRetentionPolicyService -> SuperadminDataArchivalRetentionPolicyReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminDataArchivalRetentionPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archival-retention-policy/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';

export interface RetentionPolicyRecord {
  readonly archiveAfterDays: number;
  readonly purgeAfterDays: number;
  readonly legalHoldEnabled: boolean;
  readonly updatedAt: string;
}

export interface RetentionRuleRecord {
  readonly id: string;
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
  readonly sourceTable: string;
  readonly recordCount: number;
  readonly sizeBytes: number;
  readonly storageTier: string;
  readonly archivedAt: string;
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

  async savePolicyAsync(policy: RetentionPolicyRecord): Promise<RetentionPolicyRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
         VALUES ('default', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [JSON.stringify(policy)],
      )) as Array<{ payload?: RetentionPolicyRecord }>;
      return rows[0]?.payload ?? policy;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist retention policy in PostgreSQL');
    }
  }

  async listRulesAsync(): Promise<RetentionRuleRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'rule:%' ORDER BY updated_at DESC`,
      )) as Array<{ payload: RetentionRuleRecord }>;
      return rows.map((r) => r.payload);
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to list retention rules from PostgreSQL');
    }
  }

  async saveRuleAsync(rule: RetentionRuleRecord): Promise<RetentionRuleRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [`rule:${rule.id}`, JSON.stringify(rule)],
      )) as Array<{ payload?: RetentionRuleRecord }>;
      return rows[0]?.payload ?? rule;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist retention rule in PostgreSQL');
    }
  }

  async saveRecordActionAsync(action: ArchiveRecordActionState): Promise<ArchiveRecordActionState> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [`record:${action.recordId}`, JSON.stringify(action)],
      )) as Array<{ payload?: ArchiveRecordActionState }>;
      return rows[0]?.payload ?? action;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist archive record action in PostgreSQL');
    }
  }

  async listArchiveRecordsAsync(filters?: { entityType?: string; storageTier?: string }): Promise<ArchivedRecordItemView[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT
           ar.id::text AS id,
           ar.entity_type,
           ar.storage_tier,
           ar.size_bytes::bigint AS size_bytes,
           ar.archived_at,
           ar.purge_eligible_at,
           ar.status,
           COALESCE((act.payload->>'legalHold')::boolean, false) AS is_legal_hold
         FROM public.superadmin_archive_records ar
         LEFT JOIN public.superadmin_data_archival_policies_records act
           ON act.id = ('record:' || ar.id::text) AND act.deleted_at IS NULL
         WHERE ar.deleted_at IS NULL
           AND ($1::text IS NULL OR ar.entity_type = $1::text)
           AND ($2::text IS NULL OR ar.storage_tier = $2::text)
         ORDER BY ar.archived_at DESC
         LIMIT 200`,
        [filters?.entityType || null, filters?.storageTier || null],
      )) as Array<Record<string, unknown>>;

      return rows.map((r) => ({
        id: String(r.id),
        entityType: String(r.entity_type ?? 'AUDIT_LOGS'),
        sourceTable: String(r.entity_type ?? 'archive_records'),
        recordCount: 1,
        sizeBytes: Number(r.size_bytes ?? 0),
        storageTier: String(r.storage_tier ?? 'COLD_GLACIER_VAULT'),
        archivedAt: r.archived_at ? new Date(String(r.archived_at)).toISOString() : new Date().toISOString(),
        expiresAt: r.purge_eligible_at ? new Date(String(r.purge_eligible_at)).toISOString() : null,
        isLegalHold: Boolean(r.is_legal_hold),
        status: String(r.status ?? 'ARCHIVED'),
      }));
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
      const [arStats, ruleStats, holdStats] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS cnt, COALESCE(SUM(size_bytes), 0)::bigint AS bytes
           FROM public.superadmin_archive_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ cnt?: number; bytes?: string | number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'rule:%'`,
        ) as Promise<Array<{ cnt?: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_legal_holds WHERE deleted_at IS NULL AND released_at IS NULL`,
        ) as Promise<Array<{ cnt?: number }>>,
      ]);

      const totalArchivedRecords = Number(arStats[0]?.cnt ?? 0);
      return {
        totalArchivedCount: totalArchivedRecords,
        totalArchivedRecords,
        totalColdStorageBytes: Number(arStats[0]?.bytes ?? 0),
        activeRetentionRulesCount: Math.max(1, Number(ruleStats[0]?.cnt ?? 0)),
        activeLegalHoldsCount: Number(holdStats[0]?.cnt ?? 0),
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to aggregate archival overview from PostgreSQL');
    }
  }
}
