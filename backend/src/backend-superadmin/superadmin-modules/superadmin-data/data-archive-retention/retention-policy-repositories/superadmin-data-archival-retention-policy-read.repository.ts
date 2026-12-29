// RESPONSIBILITY: Strictly read-only PostgreSQL repository for data-archival-retention-policy (fail-closed, deterministic ordering, no silent catch).
// FLOW: SuperadminDataArchivalRetentionPolicyService -> SuperadminDataArchivalRetentionPolicyReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminDataArchivalRetentionPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';
import {
  type ArchiveRecordActionState,
  type ArchivedRecordItemView,
  DEFAULT_POLICY,
  type OverviewStatsRecord,
  POLICY_SELECT_COLUMNS,
  RECORD_ACTION_SELECT_COLUMNS,
  RULE_SELECT_COLUMNS,
  type RetentionPolicyRecord,
  type RetentionRuleRecord,
  hydrateRule,
  mapPolicyRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read-helpers.js';
import {
  mapArchiveRecordRow,
  mapCanonicalRuleRow,
  mapRecordActionRow,
  mapRuleRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-row-mappers.js';

const ARCHIVE_LIST_SQL = `SELECT ar.id::text AS id, ar.library_id::text AS tenant_id,
  COALESCE(l.name, 'Platform') AS tenant_name, ar.entity_type,
  COALESCE(ar.record_identifier, ar.id::text) AS record_identifier,
  COALESCE(ar.summary, '') AS summary, ar.storage_tier, ar.size_bytes::bigint AS size_bytes,
  ar.original_created_at, ar.archived_at, ar.purge_scheduled_at AS purge_eligible_at,
  COALESCE(act.status, 'ARCHIVED') AS status, COALESCE(act.legal_hold, false) AS is_legal_hold
FROM public.superadmin_archive_records ar
LEFT JOIN public.libraries l ON l.id = ar.library_id AND l.deleted_at IS NULL
LEFT JOIN public.superadmin_data_archival_policies_records act
  ON act.id = ('record:' || ar.id::text) AND act.deleted_at IS NULL
WHERE ar.deleted_at IS NULL
  AND ($1::text IS NULL OR ar.entity_type = $1::text)
  AND ($2::text IS NULL OR ar.storage_tier = $2::text)
ORDER BY ar.archived_at DESC, ar.id DESC LIMIT 200`;

/** Authoritative read-only PostgreSQL repository for retention policies, rules, and archive record projections. */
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

  private async runRead<T>(fallback: string, work: (ds: DataSource) => Promise<T>): Promise<T> {
    const ds = this.assertReady();
    try {
      return await work(ds);
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException(fallback);
    }
  }

  /** Reads the global retention policy row from PostgreSQL. */
  async getPolicyAsync(): Promise<RetentionPolicyRecord> {
    return this.runRead('Failed to query retention policy from PostgreSQL', async (ds) => {
      const rows = (await ds.query(
        `SELECT ${POLICY_SELECT_COLUMNS} FROM public.superadmin_data_archival_policies_records
         WHERE deleted_at IS NULL AND id = 'default' LIMIT 1`,
      )) as Array<Record<string, unknown>>;
      return rows[0] ? mapPolicyRow(rows[0]) : DEFAULT_POLICY;
    });
  }

  /** Lists active retention rules with accurate per-entity-type legal hold counts (fail closed on DB errors). */
  async listRulesAsync(): Promise<RetentionRuleRecord[]> {
    return this.runRead('Failed to list retention rules from PostgreSQL', async (ds) => {
      const [rows, holdByTypeRows] = await Promise.all([
        ds.query(
          `SELECT ${RULE_SELECT_COLUMNS} FROM public.superadmin_data_archival_policies_records
           WHERE deleted_at IS NULL AND id LIKE 'rule:%' ORDER BY updated_at DESC, id DESC LIMIT 200`,
        ) as Promise<Array<Record<string, unknown>>>,
        ds.query(
          `SELECT ar.entity_type, COUNT(*)::int AS cnt FROM public.superadmin_archive_records ar
           INNER JOIN public.superadmin_data_archival_policies_records act
             ON act.id = ('record:' || ar.id::text) AND act.deleted_at IS NULL AND act.legal_hold = true
           WHERE ar.deleted_at IS NULL GROUP BY ar.entity_type`,
        ) as Promise<Array<{ entity_type?: string; cnt?: number }>>,
      ]);
      const holdCounts = new Map<string, number>();
      for (const h of holdByTypeRows) if (h.entity_type) holdCounts.set(String(h.entity_type), Number(h.cnt ?? 0));
      if (rows.length > 0) {
        return rows.map((r) => {
          const mapped = mapRuleRow(r);
          return hydrateRule(mapped, holdCounts.get(String(mapped.entityType ?? '')) ?? 0);
        });
      }
      const canonicalRows = (await ds.query(
        `SELECT id::text AS id, entity_type, description, retention_period_days, post_retention_action,
                target_storage_tier, is_enabled, auto_purge_schedule, last_run_at, next_run_at, updated_at
         FROM public.superadmin_retention_rules WHERE deleted_at IS NULL ORDER BY entity_type ASC, id ASC LIMIT 200`,
      )) as Array<Record<string, unknown>>;
      return canonicalRows.map((c) => {
        const mapped = mapCanonicalRuleRow(c);
        return hydrateRule(mapped, holdCounts.get(String(mapped.entityType ?? '')) ?? 0);
      });
    });
  }

  /** Finds a single active retention rule by ID (fails closed on DB errors). */
  async findRuleByIdAsync(ruleId: string): Promise<RetentionRuleRecord | null> {
    return this.runRead('Failed to look up retention rule in PostgreSQL', async (ds) => {
      const rows = (await ds.query(
        `SELECT ${RULE_SELECT_COLUMNS} FROM public.superadmin_data_archival_policies_records
         WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [`rule:${ruleId}`],
      )) as Array<Record<string, unknown>>;
      return rows[0] ? hydrateRule(mapRuleRow(rows[0])) : null;
    });
  }

  /** Reads persisted action/legal-hold state for an archive record (fails closed so holds are never bypassed). */
  async getRecordActionAsync(recordId: string): Promise<ArchiveRecordActionState | null> {
    return this.runRead('Failed to verify archive record legal hold state', async (ds) => {
      const rows = (await ds.query(
        `SELECT ${RECORD_ACTION_SELECT_COLUMNS} FROM public.superadmin_data_archival_policies_records
         WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [`record:${recordId}`],
      )) as Array<Record<string, unknown>>;
      return rows[0] ? mapRecordActionRow(rows[0]) : null;
    });
  }

  /** Returns true only when an active (non-deleted) row exists in public.superadmin_archive_records. */
  async archiveRecordExistsAsync(recordId: string): Promise<boolean> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(recordId)) {
      return false;
    }
    return this.runRead('Failed to verify archive record existence in PostgreSQL', async (ds) => {
      const rows = (await ds.query(
        `SELECT 1 FROM public.superadmin_archive_records WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [recordId],
      )) as Array<Record<string, unknown>>;
      return rows.length > 0;
    });
  }

  /** Lists archived records with parameterized allowlisted filters and deterministic ordering. */
  async listArchiveRecordsAsync(filters?: { entityType?: string; storageTier?: string }): Promise<ArchivedRecordItemView[]> {
    const entityType = filters?.entityType && filters.entityType !== 'ALL' ? filters.entityType : null;
    const storageTier = filters?.storageTier && filters.storageTier !== 'ALL' ? filters.storageTier : null;
    return this.runRead('Failed to query archive records from PostgreSQL', async (ds) => {
      const rows = (await ds.query(ARCHIVE_LIST_SQL, [entityType, storageTier])) as Array<Record<string, unknown>>;
      return rows.map(mapArchiveRecordRow);
    });
  }

  /** Aggregates exact retention and archival counts (preserves real zeros; excludes released legal holds). */
  async getOverviewStatsAsync(): Promise<OverviewStatsRecord> {
    return this.runRead('Failed to aggregate archival overview from PostgreSQL', async (ds) => {
      const [arStats, ruleStats, canonicalStats, holdStats, jsonHoldStats] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS cnt, COALESCE(SUM(size_bytes), 0)::bigint AS bytes FROM public.superadmin_archive_records WHERE deleted_at IS NULL`) as Promise<Array<{ cnt?: number; bytes?: string | number }>>,
        ds.query(`SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'rule:%'`) as Promise<Array<{ cnt?: number }>>,
        ds.query(`SELECT COUNT(*)::int AS cnt FROM public.superadmin_retention_rules WHERE deleted_at IS NULL`) as Promise<Array<{ cnt?: number }>>,
        ds.query(`SELECT COUNT(*)::int AS cnt FROM (SELECT DISTINCT ON (archive_record_id) action FROM public.superadmin_legal_holds ORDER BY archive_record_id, occurred_at DESC, id DESC) latest WHERE latest.action = 'HOLD'`) as Promise<Array<{ cnt?: number }>>,
        ds.query(`SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'record:%' AND legal_hold = true`) as Promise<Array<{ cnt?: number }>>,
      ]);
      const totalArchivedRecords = Number(arStats[0]?.cnt ?? 0);
      const customRules = Number(ruleStats[0]?.cnt ?? 0);
      return {
        totalArchivedCount: totalArchivedRecords,
        totalArchivedRecords,
        totalColdStorageBytes: Number(arStats[0]?.bytes ?? 0),
        activeRetentionRulesCount: customRules > 0 ? customRules : Number(canonicalStats[0]?.cnt ?? 0),
        activeLegalHoldsCount: Number(holdStats[0]?.cnt ?? 0) + Number(jsonHoldStats[0]?.cnt ?? 0),
      };
    });
  }
}
