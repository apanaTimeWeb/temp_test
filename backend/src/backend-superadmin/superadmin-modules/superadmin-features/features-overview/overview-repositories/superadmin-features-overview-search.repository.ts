// RESPONSIBILITY: Persistence layer for features-overview (search): fail-closed PostgreSQL access on superadmin_features_overview_records with transactional audit/outbox logging (Rule 7 & Rule 89).
// FLOW: Services -> SuperadminFeaturesOverviewSearchRepository -> PostgreSQL (superadmin_features_overview_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource, EntityManager } from 'typeorm';

import { SuperadminFeaturesOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const FEATURES_SELECT_COLUMNS =
  'module_id, module_key, name, description, category, min_plan_tier, api_endpoints, platform_default, starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed, updated_at';

interface PlatformModuleStateRow {
  readonly module_id: string;
  readonly module_key: string;
  readonly name: string;
  readonly description: string;
  readonly category: PlatformModuleStateRecord['category'];
  readonly min_plan_tier: PlatformModuleStateRecord['minPlanTier'];
  readonly api_endpoints: readonly string[] | string;
  readonly platform_default: boolean;
  readonly starter_plan_allowed: boolean;
  readonly professional_plan_allowed: boolean;
  readonly enterprise_plan_allowed: boolean;
  readonly updated_at: Date | string;
}

function mapPlatformModuleRow(row: PlatformModuleStateRow): PlatformModuleStateRecord {
  const endpoints =
    typeof row.api_endpoints === 'string'
      ? (JSON.parse(row.api_endpoints) as readonly string[])
      : Array.isArray(row.api_endpoints)
        ? row.api_endpoints
        : [];
  return {
    moduleId: row.module_id,
    key: row.module_key,
    name: row.name,
    description: row.description,
    category: row.category,
    minPlanTier: row.min_plan_tier,
    apiEndpoints: endpoints,
    platformDefault: Boolean(row.platform_default),
    starterPlanAllowed: Boolean(row.starter_plan_allowed),
    professionalPlanAllowed: Boolean(row.professional_plan_allowed),
    enterprisePlanAllowed: Boolean(row.enterprise_plan_allowed),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function toNullableUuid(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export interface FeatureGovernanceAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly eventType: string;
  readonly payload?: Record<string, unknown>;
}

/**
 * superadmin-features-overview-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewSearchRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminFeaturesOverviewInternalException(
        'FEATURES.OVERVIEW.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for features overview.',
      );
    }
    return this.dataSource;
  }

  private async runWithTransaction<T>(fn: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = this.assertDataSource();
    if (typeof ds.transaction === 'function') {
      return ds.transaction(async (manager: EntityManager) => fn((sql, params) => manager.query(sql, params)));
    }
    return fn((sql, params) => ds.query(sql, params));
  }

  private async loadAllRecords(): Promise<readonly PlatformModuleStateRecord[]> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${FEATURES_SELECT_COLUMNS} FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL ORDER BY module_id ASC`,
      )) as PlatformModuleStateRow[];
      return rows.map((r) => mapPlatformModuleRow(r));
    } catch (error) {
      if (error instanceof SuperadminFeaturesOverviewInternalException) {
        throw error;
      }
      throw new SuperadminFeaturesOverviewInternalException(
        'FEATURES.OVERVIEW.QUERY_FAILED',
        'Failed to query features overview records from PostgreSQL.',
      );
    }
  }

  /**
   * @description Persists module governance state in PostgreSQL with transactional audit/outbox records.
   */
  async saveAsync(record: PlatformModuleStateRecord, auditCtx?: FeatureGovernanceAuditContext): Promise<void> {
    try {
      await this.runWithTransaction(async (query) => {
        await query(
          `INSERT INTO public.superadmin_features_overview_records (
             module_id, module_key, name, description, category, min_plan_tier,
             api_endpoints, platform_default, starter_plan_allowed,
             professional_plan_allowed, enterprise_plan_allowed, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, NOW())
           ON CONFLICT (module_id) DO UPDATE SET
             module_key = EXCLUDED.module_key,
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             category = EXCLUDED.category,
             min_plan_tier = EXCLUDED.min_plan_tier,
             api_endpoints = EXCLUDED.api_endpoints,
             platform_default = EXCLUDED.platform_default,
             starter_plan_allowed = EXCLUDED.starter_plan_allowed,
             professional_plan_allowed = EXCLUDED.professional_plan_allowed,
             enterprise_plan_allowed = EXCLUDED.enterprise_plan_allowed,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            record.moduleId,
            record.key,
            record.name,
            record.description,
            record.category,
            record.minPlanTier,
            JSON.stringify(record.apiEndpoints ?? []),
            Boolean(record.platformDefault),
            Boolean(record.starterPlanAllowed),
            Boolean(record.professionalPlanAllowed),
            Boolean(record.enterprisePlanAllowed),
          ],
        );

        const auditId = randomUUID();
        const outboxId = randomUUID();
        const eventId = randomUUID();
        const requestId = randomUUID();
        const operation = auditCtx?.operation ?? 'FEATURES_OVERVIEW_MODULE_UPDATED';
        const eventType = auditCtx?.eventType ?? 'superadmin.features_overview.module_updated';

        await query(
          `INSERT INTO public.audit_logs
            (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
           VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', 'platform_feature_module', NULL, $5, NULL, NULL, $6, NULL, NULL, $7::jsonb, NULL, NOW())`,
          [
            auditId,
            toNullableUuid(auditCtx?.actorId),
            auditCtx?.actorRole ?? 'SUPERADMIN',
            operation,
            requestId,
            `Updated module ${record.moduleId} governance configuration`,
            JSON.stringify({ moduleId: record.moduleId, ...(auditCtx?.payload ?? {}), moduleState: record }),
          ],
        );

        await query(
          `INSERT INTO public.outbox_events
            (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
           VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
          [
            outboxId,
            eventId,
            eventType,
            toNullableUuid(record.moduleId) ?? outboxId,
            JSON.stringify({ moduleId: record.moduleId, ...(auditCtx?.payload ?? {}) }),
          ],
        );
      });
    } catch (error) {
      if (error instanceof SuperadminFeaturesOverviewInternalException) {
        throw error;
      }
      throw new SuperadminFeaturesOverviewInternalException(
        'FEATURES.OVERVIEW.SAVE_FAILED',
        'Failed to persist features overview record to PostgreSQL.',
      );
    }
  }

  /**
   * @description Loads a single module state by moduleId from PostgreSQL.
   */
  async findByIdAsync(moduleId: string): Promise<PlatformModuleStateRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${FEATURES_SELECT_COLUMNS} FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL AND module_id = $1 LIMIT 1`,
        [moduleId],
      )) as PlatformModuleStateRow[];
      return rows[0] ? mapPlatformModuleRow(rows[0]) : null;
    } catch (error) {
      if (error instanceof SuperadminFeaturesOverviewInternalException) {
        throw error;
      }
      throw new SuperadminFeaturesOverviewInternalException(
        'FEATURES.OVERVIEW.QUERY_FAILED',
        'Failed to query features overview record from PostgreSQL.',
      );
    }
  }

  async allAsync(): Promise<readonly PlatformModuleStateRecord[]> {
    return this.loadAllRecords();
  }

  async listAsync(filters: { search?: string; category?: string }): Promise<readonly PlatformModuleStateRecord[]> {
    return this.filterRows(await this.loadAllRecords(), filters);
  }

  private filterRows(
    rows: readonly PlatformModuleStateRecord[],
    filters: { search?: string; category?: string },
  ): readonly PlatformModuleStateRecord[] {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const category = filters.category?.trim().toLowerCase() ?? '';
    return rows.filter((mod) => {
      if (search) {
        const hay = `${mod.moduleId} ${mod.key} ${mod.name} ${mod.description}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (category && category !== 'all' && mod.category !== category) {
        return false;
      }
      return true;
    });
  }

  /**
   * Lists registered platform libraries and their active branches for tenant feature override targeting.
   */
  async listTenantsAsync(): Promise<
    ReadonlyArray<{
      id: string;
      name: string;
      code: string;
      planTier: string;
      branches: ReadonlyArray<{ id: string; name: string; code: string }>;
    }>
  > {
    const ds = this.assertDataSource();
    try {
      const libs = (await ds.query(
        `SELECT l.id::text AS id, l.name, l.code, COALESCE(p.tier_type, p.name, 'Starter') AS plan_tier
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id
             AND s.deleted_at IS NULL
             AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
           ORDER BY s.updated_at DESC
           LIMIT 1
         ) sub ON TRUE
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         WHERE l.deleted_at IS NULL
         ORDER BY l.name ASC
         LIMIT 200`,
      )) as Array<{ id: unknown; name: unknown; code: unknown; plan_tier: unknown }>;

      const branches = (await ds.query(
        `SELECT id::text AS id, library_id::text AS library_id, name, code
         FROM public.branches
         WHERE deleted_at IS NULL AND status != 'closed'
         ORDER BY name ASC`,
      )) as Array<{ id: unknown; library_id: unknown; name: unknown; code: unknown }>;

      const branchMap = new Map<string, Array<{ id: string; name: string; code: string }>>();
      for (const b of branches) {
        const lid = String(b.library_id ?? '');
        if (!lid) continue;
        const list = branchMap.get(lid) ?? [];
        list.push({ id: String(b.id ?? ''), name: String(b.name ?? ''), code: String(b.code ?? '') });
        branchMap.set(lid, list);
      }

      return libs.map((lib) => {
        const id = String(lib.id ?? '');
        return {
          id,
          name: String(lib.name ?? ''),
          code: String(lib.code ?? ''),
          planTier: String(lib.plan_tier ?? 'Starter'),
          branches: branchMap.get(id) ?? [],
        };
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminFeaturesOverviewInternalException) throw error;
      throw new SuperadminFeaturesOverviewInternalException(
        'FEATURES.OVERVIEW.TENANTS_QUERY_FAILED',
        'Failed to query platform libraries from PostgreSQL.',
      );
    }
  }
}
