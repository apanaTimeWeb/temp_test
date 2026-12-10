// RESPONSIBILITY: Persistence layer for features-overview (search): parameterized data access on superadmin_features_overview_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminFeaturesOverviewApiGuardSimulationService | SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewPlatformModuleStateQueryService | SuperadminFeaturesOverviewPlatformToggleService -> SuperadminFeaturesOverviewSearchRepository -> PostgreSQL (superadmin_features_overview_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewSearchRepository {
  private readonly records = new Map<string, PlatformModuleStateRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_features_overview_records (
        module_id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_features_overview_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  private async loadAllRecords(): Promise<readonly PlatformModuleStateRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL ORDER BY module_id ASC`,
      )) as Array<{ payload: PlatformModuleStateRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.records.size > 0) {
        for (const mod of this.records.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_features_overview_records (module_id, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (module_id) DO NOTHING`,
            [mod.moduleId, JSON.stringify(mod)],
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
  seed(records: readonly PlatformModuleStateRecord[]): void {
    this.records.clear();
    for (const mod of records) {
      this.records.set(mod.moduleId, mod);
    }
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: PlatformModuleStateRecord): void {
    this.records.set(record.moduleId, record);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: PlatformModuleStateRecord): Promise<void> {
    this.records.set(record.moduleId, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_features_overview_records (module_id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (module_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.moduleId, JSON.stringify(record)],
      );
    }
  }

  /**
   * @description Executes findById operation.
   * @returns Operation result.
   */
  findById(moduleId: string): PlatformModuleStateRecord | null {
    return this.records.get(moduleId) ?? null;
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(moduleId: string): Promise<PlatformModuleStateRecord | null> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL AND module_id = $1 LIMIT 1`,
        [moduleId],
      )) as Array<{ payload: PlatformModuleStateRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.records.get(moduleId) ?? null;
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly PlatformModuleStateRecord[] {
    return Array.from(this.records.values());
  }

  /**
   * @description Executes allAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async allAsync(): Promise<readonly PlatformModuleStateRecord[]> {
    return this.loadAllRecords();
  }

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(filters: { search?: string; category?: string }): readonly PlatformModuleStateRecord[] {
    return this.filterRows(Array.from(this.records.values()), filters);
  }

  /**
   * @description Executes listAsync operation.
   * @returns Promise resolving to the operation result.
   */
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
}
