// RESPONSIBILITY: Persistence layer for features-tenant-overrides (search): parameterized data access on superadmin_features_tenant_overrides_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminFeaturesTenantOverridesQueryService -> SuperadminFeaturesTenantOverridesSearchRepository -> PostgreSQL (superadmin_features_tenant_overrides_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import type { DataSource } from 'typeorm';
import type { TenantModuleOverrideRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

/**
 * superadmin-features-tenant-overrides-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesTenantOverridesSearchRepository {
  private readonly records = new Map<string, TenantModuleOverrideRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_features_tenant_overrides_records (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_features_tenant_overrides_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  private async loadAllRecords(): Promise<readonly TenantModuleOverrideRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_features_tenant_overrides_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: TenantModuleOverrideRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.records.size > 0) {
        for (const item of this.records.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_features_tenant_overrides_records (id, tenant_id, payload, updated_at)
             VALUES ($1, $2, $3::jsonb, NOW()) ON CONFLICT (id) DO NOTHING`,
            [item.id, item.tenantId, JSON.stringify(item)],
          );
        }
      }
    }
    return Array.from(this.records.values());
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly TenantModuleOverrideRecord[]): void {
    this.records.clear();
    for (const item of items) {
      this.records.set(item.id, item);
    }
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: TenantModuleOverrideRecord): void {
    this.records.set(record.id, record);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: TenantModuleOverrideRecord): Promise<void> {
    this.records.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_features_tenant_overrides_records (id, tenant_id, payload, updated_at)
         VALUES ($1, $2, $3::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET tenant_id = EXCLUDED.tenant_id, payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, record.tenantId, JSON.stringify(record)],
      );
    }
  }

  /**
   * @description Executes deleteById operation.
   * @returns Operation result.
   */
  deleteById(id: string): boolean {
    return this.records.delete(id);
  }

  /**
   * @description Executes deleteByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async deleteByIdAsync(id: string): Promise<boolean> {
    const deletedLocal = this.records.delete(id);
    if (await this.ensureTables()) {
      const rows = extractReturningRows<{ id: string }>(
        await this.dataSource!.query(
          `UPDATE public.superadmin_features_tenant_overrides_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [id],
        ),
      );
      return rows.length > 0 || deletedLocal;
    }
    return deletedLocal;
  }

  /**
   * @description Executes findById operation.
   * @returns Operation result.
   */
  findById(id: string): TenantModuleOverrideRecord | null {
    return this.records.get(id) ?? null;
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(id: string): Promise<TenantModuleOverrideRecord | null> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_features_tenant_overrides_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: TenantModuleOverrideRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.records.get(id) ?? null;
  }

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(tenantId?: string): readonly TenantModuleOverrideRecord[] {
    const all = Array.from(this.records.values());
    if (!tenantId) return all;
    return all.filter((r) => r.tenantId === tenantId);
  }

  /**
   * @description Executes listAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async listAsync(tenantId?: string): Promise<readonly TenantModuleOverrideRecord[]> {
    const all = await this.loadAllRecords();
    if (!tenantId) return all;
    return all.filter((r) => r.tenantId === tenantId);
  }
}
