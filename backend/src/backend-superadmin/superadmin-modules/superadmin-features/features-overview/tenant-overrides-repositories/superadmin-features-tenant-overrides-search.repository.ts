// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for features-tenant-overrides with transactional audit/outbox logging (Rule 7 & Rule 89).
// FLOW: SuperadminFeaturesTenantOverridesQueryService -> SuperadminFeaturesTenantOverridesSearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  SuperadminTenantOverridesConflictException,
  SuperadminTenantOverridesInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-exceptions/superadmin-features-tenant-overrides-exceptions.js';
import {
  mapTenantOverridePgError,
  mapTenantOverrideRow,
  type TenantOverrideAuditContext,
  type TenantOverrideRow,
  toNullableUuid,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-repositories/superadmin-features-tenant-overrides-helpers.js';
import type { TenantModuleOverrideRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

export type { TenantOverrideAuditContext };

const OVERRIDE_SELECT_COLUMNS =
  'id, tenant_id, tenant_name, branch_id, branch_name, portal_scope, module_id, module_name, override_status, reason, updated_at, updated_by, expires_at';

@Injectable()
export class SuperadminFeaturesTenantOverridesSearchRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminTenantOverridesInternalException('FEATURES.TENANT_OVERRIDES.DATASOURCE_UNAVAILABLE', 'Authoritative PostgreSQL DataSource is not initialized for tenant overrides.');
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

  private async recordAuditAndOutbox(
    query: (sql: string, params?: unknown[]) => Promise<unknown>,
    input: {
      readonly actorId: string; readonly actorRole: string; readonly operation: string;
      readonly resourceId: string; readonly libraryId: string; readonly eventType: string;
      readonly detail: string; readonly payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const outboxId = randomUUID();
    const candidateLibId = toNullableUuid(input.libraryId);
    let verifiedLibId: string | null = null;
    if (candidateLibId) {
      const libRows = extractReturningRows<{ id?: string }>(await query('SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1', [candidateLibId]));
      if (libRows.length > 0) verifiedLibId = candidateLibId;
    }
    await query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
       VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', 'tenant_feature_override', $5::text, $6, NULL, NULL, $7, $8, NULL, $9::jsonb, NULL, NOW())`,
      [randomUUID(), toNullableUuid(input.actorId), input.actorRole, input.operation, input.resourceId, randomUUID(), input.detail, verifiedLibId, JSON.stringify(input.payload)],
    );
    await query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
      [outboxId, randomUUID(), input.eventType, toNullableUuid(input.resourceId) ?? outboxId, JSON.stringify({ overrideId: input.resourceId, tenantId: input.libraryId, ...input.payload })],
    );
  }

  async saveAsync(record: TenantModuleOverrideRecord, auditCtx?: TenantOverrideAuditContext): Promise<void> {
    try {
      await this.runWithTransaction(async (query) => {
        if (record.overrideStatus === 'Force_Disabled') {
          const coreRows = extractReturningRows<{ is_core?: boolean }>(
            await query(
              `SELECT is_core FROM public.superadmin_features_overview_records WHERE module_id = $1 AND deleted_at IS NULL LIMIT 1`,
              [record.moduleId],
            ),
          );
          if (coreRows[0]?.is_core === true) {
            throw new SuperadminTenantOverridesConflictException(
              'FEATURES.TENANT_OVERRIDES.CORE_MODULE_LOCKED',
              `Core module ${record.moduleId} is mandatory and cannot be force-disabled.`,
            );
          }
        }
        const portalScope = record.portalScope ?? 'BOTH';
        await query(
          `UPDATE public.superadmin_features_tenant_overrides_records SET deleted_at = NOW(), updated_at = NOW()
           WHERE deleted_at IS NULL AND tenant_id = $1 AND COALESCE(branch_id, '') = $2 AND module_id = $3 AND id <> $4
             AND (portal_scope = $5 OR portal_scope = 'BOTH' OR $5 = 'BOTH')`,
          [record.tenantId, record.branchId ?? '', record.moduleId, record.id, portalScope],
        );
        const rows = extractReturningRows<{ id?: string }>(await query(
          `INSERT INTO public.superadmin_features_tenant_overrides_records (
             id, tenant_id, tenant_name, branch_id, branch_name, module_id, module_name,
             override_status, reason, updated_by, expires_at, portal_scope, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
           ON CONFLICT (id) DO UPDATE SET
             tenant_id = EXCLUDED.tenant_id, tenant_name = EXCLUDED.tenant_name, branch_id = EXCLUDED.branch_id,
             branch_name = EXCLUDED.branch_name, module_id = EXCLUDED.module_id, module_name = EXCLUDED.module_name,
             override_status = EXCLUDED.override_status, reason = EXCLUDED.reason, updated_by = EXCLUDED.updated_by,
             expires_at = EXCLUDED.expires_at, portal_scope = EXCLUDED.portal_scope, updated_at = NOW()
           WHERE public.superadmin_features_tenant_overrides_records.deleted_at IS NULL
           RETURNING id`,
          [record.id, record.tenantId, record.tenantName, record.branchId ?? null, record.branchName ?? null, record.moduleId, record.moduleName, record.overrideStatus, record.reason, record.updatedBy, record.expiresAt ?? null, portalScope],
        ));
        if (rows.length === 0) {
          throw new SuperadminTenantOverridesConflictException('FEATURES.TENANT_OVERRIDES.OVERRIDE_DELETED', `Tenant override ${record.id} is soft-deleted and cannot be overwritten.`);
        }
        await this.recordAuditAndOutbox(query, {
          actorId: auditCtx?.actorId ?? record.updatedBy, actorRole: auditCtx?.actorRole ?? 'SUPERADMIN',
          operation: 'TENANT_FEATURE_OVERRIDE_SAVED', resourceId: record.id, libraryId: record.tenantId,
          eventType: 'FEATURES.TENANT_OVERRIDE.SAVED',
          detail: `Saved ${record.overrideStatus} override on ${record.moduleId} for ${record.tenantName}`,
          payload: record as unknown as Record<string, unknown>,
        });
      });
    } catch (error) {
      mapTenantOverridePgError(error, 'FEATURES.TENANT_OVERRIDES.SAVE_FAILED', 'Failed to persist tenant override to PostgreSQL.');
    }
  }

  async deleteByIdAsync(id: string, auditCtx?: TenantOverrideAuditContext): Promise<{ readonly deleted: boolean; readonly tenantId?: string }> {
    try {
      return await this.runWithTransaction(async (query) => {
        const rows = extractReturningRows<{ id: string; tenant_id?: string }>(
          await query(
            `UPDATE public.superadmin_features_tenant_overrides_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id, tenant_id`,
            [id],
          ),
        );
        if (rows.length === 0) return { deleted: false };
        const tenantId = rows[0]?.tenant_id ?? '';
        await this.recordAuditAndOutbox(query, {
          actorId: auditCtx?.actorId ?? '', actorRole: auditCtx?.actorRole ?? 'SUPERADMIN',
          operation: 'TENANT_FEATURE_OVERRIDE_DELETED', resourceId: id, libraryId: tenantId,
          eventType: 'FEATURES.TENANT_OVERRIDE.DELETED', detail: `Removed tenant feature override ${id}`, payload: { id, tenantId },
        });
        return { deleted: true, tenantId };
      });
    } catch (error) {
      mapTenantOverridePgError(error, 'FEATURES.TENANT_OVERRIDES.DELETE_FAILED', 'Failed to delete tenant override in PostgreSQL.');
    }
  }

  async findByIdAsync(id: string): Promise<TenantModuleOverrideRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${OVERRIDE_SELECT_COLUMNS} FROM public.superadmin_features_tenant_overrides_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as TenantOverrideRow[];
      return rows[0] ? mapTenantOverrideRow(rows[0]) : null;
    } catch (error) {
      mapTenantOverridePgError(error, 'FEATURES.TENANT_OVERRIDES.QUERY_FAILED', 'Failed to query tenant override from PostgreSQL.');
    }
  }

  async listAsync(tenantId?: string): Promise<readonly TenantModuleOverrideRecord[]> {
    const ds = this.assertDataSource();
    try {
      const params: unknown[] = [];
      const tenantFilter = tenantId ? (params.push(tenantId), `AND tenant_id = $1`) : '';
      const rows = (await ds.query(
        `SELECT ${OVERRIDE_SELECT_COLUMNS} FROM public.superadmin_features_tenant_overrides_records WHERE deleted_at IS NULL ${tenantFilter} ORDER BY updated_at DESC, id DESC LIMIT 200`,
        params,
      )) as TenantOverrideRow[];
      return rows.map((r) => mapTenantOverrideRow(r));
    } catch (error) {
      mapTenantOverridePgError(error, 'FEATURES.TENANT_OVERRIDES.QUERY_FAILED', 'Failed to query tenant overrides from PostgreSQL.');
    }
  }
}
