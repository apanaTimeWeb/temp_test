// RESPONSIBILITY: Persistence layer for features-tenant-overrides (search): parameterized data access on superadmin_features_tenant_overrides_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminFeaturesTenantOverridesQueryService -> SuperadminFeaturesTenantOverridesSearchRepository -> PostgreSQL (superadmin_features_tenant_overrides_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import type { DataSource } from 'typeorm';

import { SuperadminTenantOverridesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-exceptions/superadmin-features-tenant-overrides-exceptions.js';
import type { TenantModuleOverrideRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

/**
 * superadmin-features-tenant-overrides-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesTenantOverridesSearchRepository {
  private readonly records = new Map<string, TenantModuleOverrideRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminTenantOverridesInternalException(
      'FEATURES.TENANT_OVERRIDES.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for tenant overrides.',
    );
  }

  private async loadAllRecords(tenantId?: string): Promise<readonly TenantModuleOverrideRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const params: unknown[] = [];
        const tenantFilter = tenantId
          ? (() => {
              params.push(tenantId);
              return `AND tenant_id = $1`;
            })()
          : '';
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_features_tenant_overrides_records WHERE deleted_at IS NULL ${tenantFilter} ORDER BY updated_at DESC`,
          params,
        )) as Array<{ payload: TenantModuleOverrideRecord }>;
        return rows.map((r) => r.payload);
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
    const all = Array.from(this.records.values());
    if (!tenantId) return all;
    return all.filter((r) => r.tenantId === tenantId);
  }

  /**
   * @description Seeds in-memory records strictly for offline unit test harnesses.
   */
  seed(items: readonly TenantModuleOverrideRecord[]): void {
    this.records.clear();
    for (const item of items) {
      this.records.set(item.id, item);
    }
    this.seeded = true;
  }

  /**
   * @description Executes save operation.
   */
  save(record: TenantModuleOverrideRecord): void {
    this.assertReadableSource();
    this.records.set(record.id, record);
  }

  /**
   * @description Executes saveAsync operation.
   */
  async saveAsync(record: TenantModuleOverrideRecord): Promise<void> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_features_tenant_overrides_records (id, tenant_id, payload, updated_at)
           VALUES ($1, $2, $3::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET tenant_id = EXCLUDED.tenant_id, payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.id, record.tenantId, JSON.stringify(record)],
        );
        return;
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
    this.records.set(record.id, record);
  }

  /**
   * @description Executes deleteById operation.
   */
  deleteById(id: string): boolean {
    this.assertReadableSource();
    return this.records.delete(id);
  }

  /**
   * @description Executes deleteByIdAsync operation.
   */
  async deleteByIdAsync(id: string): Promise<boolean> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = extractReturningRows<{ id: string }>(
          await ds.query(
            `UPDATE public.superadmin_features_tenant_overrides_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
            [id],
          ),
        );
        return rows.length > 0;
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
    return this.records.delete(id);
  }

  /**
   * @description Executes findById operation.
   */
  findById(id: string): TenantModuleOverrideRecord | null {
    this.assertReadableSource();
    return this.records.get(id) ?? null;
  }

  /**
   * @description Executes findByIdAsync operation.
   */
  async findByIdAsync(id: string): Promise<TenantModuleOverrideRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_features_tenant_overrides_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
          [id],
        )) as Array<{ payload: TenantModuleOverrideRecord }>;
        return rows[0]?.payload ?? null;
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
    return this.records.get(id) ?? null;
  }

  /**
   * @description Executes list operation.
   */
  list(tenantId?: string): readonly TenantModuleOverrideRecord[] {
    this.assertReadableSource();
    const all = Array.from(this.records.values());
    if (!tenantId) return all;
    return all.filter((r) => r.tenantId === tenantId);
  }

  /**
   * @description Executes listAsync operation.
   */
  async listAsync(tenantId?: string): Promise<readonly TenantModuleOverrideRecord[]> {
    return this.loadAllRecords(tenantId);
  }
}
