// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for features-overview records with transactional audit/outbox logging (Rule 7 & Rule 89).
// FLOW: Services -> SuperadminFeaturesOverviewSearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  SuperadminFeaturesOverviewConflictException,
  SuperadminFeaturesOverviewInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import {
  type FeatureGovernanceAuditContext,
  filterOverviewRows,
  mapOverviewPgError,
  mapPlatformModuleRow,
  type PlatformModuleStateRow,
  toNullableUuid,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-helpers.js';
import {
  type FeatureTargetTenant,
  SuperadminFeaturesOverviewTenantsReadRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-tenants-read.repository.js';
import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export type { FeatureGovernanceAuditContext, FeatureTargetTenant };

const FEATURES_SELECT_COLUMNS =
  'module_id, module_key, name, description, category, min_plan_tier, portal_scope, parent_module_id, is_core, api_endpoints, platform_default, starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed, custom_plan_allowed, updated_at';

@Injectable()
export class SuperadminFeaturesOverviewSearchRepository {
  private readonly tenantsReader: SuperadminFeaturesOverviewTenantsReadRepository;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() tenantsReadRepository?: SuperadminFeaturesOverviewTenantsReadRepository,
  ) {
    this.tenantsReader = tenantsReadRepository ?? new SuperadminFeaturesOverviewTenantsReadRepository(dataSource);
  }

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
        `SELECT ${FEATURES_SELECT_COLUMNS} FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL ORDER BY module_id ASC LIMIT 500`,
      )) as PlatformModuleStateRow[];
      return rows.map((r) => mapPlatformModuleRow(r));
    } catch (error) {
      mapOverviewPgError(error, 'FEATURES.OVERVIEW.QUERY_FAILED', 'Failed to query features overview records from PostgreSQL.');
    }
  }

  async saveAsync(record: PlatformModuleStateRecord, auditCtx?: FeatureGovernanceAuditContext): Promise<void> {
    try {
      await this.runWithTransaction(async (query) => {
        const rows = extractReturningRows<{ module_id?: string }>(await query(
          `INSERT INTO public.superadmin_features_overview_records (
             module_id, module_key, name, description, category, min_plan_tier,
             api_endpoints, platform_default, starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed, custom_plan_allowed,
             portal_scope, parent_module_id, is_core, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
           ON CONFLICT (module_id) DO UPDATE SET
             module_key = EXCLUDED.module_key, name = EXCLUDED.name, description = EXCLUDED.description,
             category = EXCLUDED.category, min_plan_tier = EXCLUDED.min_plan_tier, api_endpoints = EXCLUDED.api_endpoints,
             platform_default = EXCLUDED.platform_default, starter_plan_allowed = EXCLUDED.starter_plan_allowed,
             professional_plan_allowed = EXCLUDED.professional_plan_allowed, enterprise_plan_allowed = EXCLUDED.enterprise_plan_allowed,
             custom_plan_allowed = EXCLUDED.custom_plan_allowed,
             portal_scope = EXCLUDED.portal_scope, parent_module_id = EXCLUDED.parent_module_id, is_core = EXCLUDED.is_core,
             updated_at = NOW()
           WHERE public.superadmin_features_overview_records.deleted_at IS NULL
           RETURNING module_id`,
          [
            record.moduleId, record.key, record.name, record.description, record.category, record.minPlanTier,
            JSON.stringify(record.apiEndpoints ?? []), Boolean(record.platformDefault),
            Boolean(record.starterPlanAllowed), Boolean(record.professionalPlanAllowed), Boolean(record.enterprisePlanAllowed),
            Boolean(record.customPlanAllowed ?? record.isCore ?? false),
            record.portalScope ?? 'BOTH', record.parentModuleId ?? null, Boolean(record.isCore),
          ],
        ));
        if (rows.length === 0) {
          throw new SuperadminFeaturesOverviewConflictException('FEATURES.OVERVIEW.MODULE_DELETED', `Module ${record.moduleId} is soft-deleted and cannot be overwritten.`);
        }
        const outboxId = randomUUID();
        const operation = auditCtx?.operation ?? 'FEATURES_OVERVIEW_MODULE_UPDATED';
        const eventType = auditCtx?.eventType ?? 'FEATURES.PLATFORM_DEFAULT.UPDATED';
        await query(
          `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
           VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', 'platform_feature_module', $5::text, $6, NULL, NULL, $7, NULL, NULL, $8::jsonb, NULL, NOW())`,
          [randomUUID(), toNullableUuid(auditCtx?.actorId), auditCtx?.actorRole ?? 'SUPERADMIN', operation, record.moduleId, randomUUID(), `Updated module ${record.moduleId} governance configuration`, JSON.stringify({ moduleId: record.moduleId, ...(auditCtx?.payload ?? {}), moduleState: record })],
        );
        await query(
          `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
           VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
          [outboxId, randomUUID(), eventType, toNullableUuid(record.moduleId) ?? outboxId, JSON.stringify({ moduleId: record.moduleId, ...(auditCtx?.payload ?? {}) })],
        );
      });
    } catch (error) {
      mapOverviewPgError(error, 'FEATURES.OVERVIEW.SAVE_FAILED', 'Failed to persist features overview record to PostgreSQL.');
    }
  }

  async findByIdAsync(moduleId: string): Promise<PlatformModuleStateRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${FEATURES_SELECT_COLUMNS} FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL AND module_id = $1 LIMIT 1`,
        [moduleId],
      )) as PlatformModuleStateRow[];
      return rows[0] ? mapPlatformModuleRow(rows[0]) : null;
    } catch (error) {
      mapOverviewPgError(error, 'FEATURES.OVERVIEW.QUERY_FAILED', 'Failed to query features overview record from PostgreSQL.');
    }
  }

  allAsync(): Promise<readonly PlatformModuleStateRecord[]> { return this.loadAllRecords(); }
  async listAsync(filters: { search?: string; category?: string; portalScope?: string }): Promise<readonly PlatformModuleStateRecord[]> {
    return filterOverviewRows(await this.loadAllRecords(), filters);
  }
  listTenantsAsync(): Promise<ReadonlyArray<FeatureTargetTenant>> { return this.tenantsReader.listTenantsAsync(); }
}
