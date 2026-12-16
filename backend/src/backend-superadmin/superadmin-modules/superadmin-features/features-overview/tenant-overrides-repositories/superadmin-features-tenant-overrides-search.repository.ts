// RESPONSIBILITY: Persistence layer for features-tenant-overrides (search): fail-closed PostgreSQL persistence on superadmin_features_tenant_overrides_records with transactional audit/outbox logging (Rule 7 & Rule 89).
// FLOW: SuperadminFeaturesTenantOverridesQueryService -> SuperadminFeaturesTenantOverridesSearchRepository -> PostgreSQL (superadmin_features_tenant_overrides_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import type { DataSource, EntityManager } from 'typeorm';

import { SuperadminTenantOverridesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-exceptions/superadmin-features-tenant-overrides-exceptions.js';
import type { TenantModuleOverrideRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const OVERRIDE_SELECT_COLUMNS =
  'id, tenant_id, tenant_name, branch_id, branch_name, module_id, module_name, override_status, reason, updated_at, updated_by, expires_at';

interface TenantOverrideRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly tenant_name: string;
  readonly branch_id: string | null;
  readonly branch_name: string | null;
  readonly module_id: string;
  readonly module_name: string;
  readonly override_status: TenantModuleOverrideRecord['overrideStatus'];
  readonly reason: string;
  readonly updated_at: Date | string;
  readonly updated_by: string;
  readonly expires_at: string | null;
}

function mapTenantOverrideRow(row: TenantOverrideRow): TenantModuleOverrideRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    ...(row.branch_id != null ? { branchId: row.branch_id } : {}),
    ...(row.branch_name != null ? { branchName: row.branch_name } : {}),
    moduleId: row.module_id,
    moduleName: row.module_name,
    overrideStatus: row.override_status,
    reason: row.reason,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    updatedBy: row.updated_by,
    ...(row.expires_at != null ? { expiresAt: row.expires_at } : {}),
  };
}

function toNullableUuid(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export interface TenantOverrideAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
}

/**
 * superadmin-features-tenant-overrides-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesTenantOverridesSearchRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminTenantOverridesInternalException(
        'FEATURES.TENANT_OVERRIDES.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for tenant overrides.',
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

  private async recordAuditAndOutbox(
    query: (sql: string, params?: unknown[]) => Promise<unknown>,
    input: {
      readonly actorId: string;
      readonly actorRole: string;
      readonly operation: string;
      readonly resourceId: string;
      readonly libraryId: string;
      readonly eventType: string;
      readonly detail: string;
      readonly payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const auditId = randomUUID();
    const outboxId = randomUUID();
    const eventId = randomUUID();
    const requestId = randomUUID();

    await query(
      `INSERT INTO public.audit_logs
        (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
       VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', 'tenant_feature_override', $5, $6, NULL, NULL, $7, $8, NULL, $9::jsonb, NULL, NOW())`,
      [
        auditId,
        toNullableUuid(input.actorId),
        input.actorRole,
        input.operation,
        toNullableUuid(input.resourceId),
        requestId,
        input.detail,
        toNullableUuid(input.libraryId),
        JSON.stringify(input.payload),
      ],
    );

    await query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
      [
        outboxId,
        eventId,
        input.eventType,
        toNullableUuid(input.resourceId) ?? outboxId,
        JSON.stringify({ overrideId: input.resourceId, tenantId: input.libraryId, ...input.payload }),
      ],
    );
  }

  private async loadAllRecords(tenantId?: string): Promise<readonly TenantModuleOverrideRecord[]> {
    const ds = this.assertDataSource();
    try {
      const params: unknown[] = [];
      const tenantFilter = tenantId
        ? (() => {
            params.push(tenantId);
            return `AND tenant_id = $1`;
          })()
        : '';
      const rows = (await ds.query(
        `SELECT ${OVERRIDE_SELECT_COLUMNS} FROM public.superadmin_features_tenant_overrides_records WHERE deleted_at IS NULL ${tenantFilter} ORDER BY updated_at DESC`,
        params,
      )) as TenantOverrideRow[];
      return rows.map((r) => mapTenantOverrideRow(r));
    } catch (error) {
      if (error instanceof SuperadminTenantOverridesInternalException) {
        throw error;
      }
      throw new SuperadminTenantOverridesInternalException(
        'FEATURES.TENANT_OVERRIDES.QUERY_FAILED',
        'Failed to query tenant overrides from PostgreSQL.',
      );
    }
  }

  /**
   * @description Saves a tenant override in PostgreSQL, superseding older overrides for the same tenant+branch+module and logging audit/outbox.
   */
  async saveAsync(record: TenantModuleOverrideRecord, auditCtx?: TenantOverrideAuditContext): Promise<void> {
    try {
      await this.runWithTransaction(async (query) => {
        await query(
          `UPDATE public.superadmin_features_tenant_overrides_records
           SET deleted_at = NOW(), updated_at = NOW()
           WHERE deleted_at IS NULL
             AND tenant_id = $1
             AND COALESCE(branch_id, '') = $2
             AND module_id = $3
             AND id <> $4`,
          [record.tenantId, record.branchId ?? '', record.moduleId, record.id],
        );

        await query(
          `INSERT INTO public.superadmin_features_tenant_overrides_records (
             id, tenant_id, tenant_name, branch_id, branch_name, module_id, module_name,
             override_status, reason, updated_by, expires_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
           ON CONFLICT (id) DO UPDATE SET
             tenant_id = EXCLUDED.tenant_id,
             tenant_name = EXCLUDED.tenant_name,
             branch_id = EXCLUDED.branch_id,
             branch_name = EXCLUDED.branch_name,
             module_id = EXCLUDED.module_id,
             module_name = EXCLUDED.module_name,
             override_status = EXCLUDED.override_status,
             reason = EXCLUDED.reason,
             updated_by = EXCLUDED.updated_by,
             expires_at = EXCLUDED.expires_at,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            record.id,
            record.tenantId,
            record.tenantName,
            record.branchId ?? null,
            record.branchName ?? null,
            record.moduleId,
            record.moduleName,
            record.overrideStatus,
            record.reason,
            record.updatedBy,
            record.expiresAt ?? null,
          ],
        );

        await this.recordAuditAndOutbox(query, {
          actorId: auditCtx?.actorId ?? record.updatedBy,
          actorRole: auditCtx?.actorRole ?? 'SUPERADMIN',
          operation: 'TENANT_FEATURE_OVERRIDE_SAVED',
          resourceId: record.id,
          libraryId: record.tenantId,
          eventType: 'superadmin.features.tenant_override.saved',
          detail: `Saved ${record.overrideStatus} override on ${record.moduleId} for ${record.tenantName}`,
          payload: record as unknown as Record<string, unknown>,
        });
      });
    } catch (error) {
      if (error instanceof SuperadminTenantOverridesInternalException) {
        throw error;
      }
      throw new SuperadminTenantOverridesInternalException(
        'FEATURES.TENANT_OVERRIDES.SAVE_FAILED',
        'Failed to persist tenant override to PostgreSQL.',
      );
    }
  }

  /**
   * @description Soft-deletes a tenant override by id in PostgreSQL and records audit/outbox entries.
   */
  async deleteByIdAsync(id: string, auditCtx?: TenantOverrideAuditContext): Promise<boolean> {
    try {
      return await this.runWithTransaction(async (query) => {
        const rows = extractReturningRows<{ id: string; tenant_id?: string }>(
          await query(
            `UPDATE public.superadmin_features_tenant_overrides_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id, tenant_id`,
            [id],
          ),
        );
        if (rows.length === 0) return false;

        const tenantId = rows[0]?.tenant_id ?? '';
        await this.recordAuditAndOutbox(query, {
          actorId: auditCtx?.actorId ?? 'superadmin',
          actorRole: auditCtx?.actorRole ?? 'SUPERADMIN',
          operation: 'TENANT_FEATURE_OVERRIDE_DELETED',
          resourceId: id,
          libraryId: tenantId,
          eventType: 'superadmin.features.tenant_override.deleted',
          detail: `Removed tenant feature override ${id}`,
          payload: { id, tenantId },
        });
        return true;
      });
    } catch (error) {
      if (error instanceof SuperadminTenantOverridesInternalException) {
        throw error;
      }
      throw new SuperadminTenantOverridesInternalException(
        'FEATURES.TENANT_OVERRIDES.DELETE_FAILED',
        'Failed to delete tenant override in PostgreSQL.',
      );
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
      if (error instanceof SuperadminTenantOverridesInternalException) {
        throw error;
      }
      throw new SuperadminTenantOverridesInternalException(
        'FEATURES.TENANT_OVERRIDES.QUERY_FAILED',
        'Failed to query tenant override from PostgreSQL.',
      );
    }
  }

  async listAsync(tenantId?: string): Promise<readonly TenantModuleOverrideRecord[]> {
    return this.loadAllRecords(tenantId);
  }
}
