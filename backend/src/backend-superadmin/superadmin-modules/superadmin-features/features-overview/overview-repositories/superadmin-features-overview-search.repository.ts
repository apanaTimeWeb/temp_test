// RESPONSIBILITY: Persistence layer for features-overview (search): parameterized data access on superadmin_features_overview_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminFeaturesOverviewApiGuardSimulationService | SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewPlatformModuleStateQueryService | SuperadminFeaturesOverviewPlatformToggleService -> SuperadminFeaturesOverviewSearchRepository -> PostgreSQL (superadmin_features_overview_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminFeaturesOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewSearchRepository {
  private readonly records = new Map<string, PlatformModuleStateRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminFeaturesOverviewInternalException(
      'FEATURES.OVERVIEW.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for features overview.',
    );
  }

  private async loadAllRecords(): Promise<readonly PlatformModuleStateRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL ORDER BY module_id ASC`,
        )) as Array<{ payload: PlatformModuleStateRecord }>;
        return rows.map((r) => r.payload);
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
    return Array.from(this.records.values());
  }

  /**
   * @description Seeds in-memory records strictly for offline unit test harnesses.
   */
  seed(records: readonly PlatformModuleStateRecord[]): void {
    this.records.clear();
    for (const mod of records) {
      this.records.set(mod.moduleId, mod);
    }
    this.seeded = true;
  }

  /**
   * @description Executes save operation.
   */
  save(record: PlatformModuleStateRecord): void {
    this.assertReadableSource();
    this.records.set(record.moduleId, record);
  }

  /**
   * @description Executes saveAsync operation.
   */
  async saveAsync(record: PlatformModuleStateRecord): Promise<void> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_features_overview_records (module_id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (module_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.moduleId, JSON.stringify(record)],
        );
        return;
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
    this.records.set(record.moduleId, record);
  }

  /**
   * @description Executes findById operation.
   */
  findById(moduleId: string): PlatformModuleStateRecord | null {
    this.assertReadableSource();
    return this.records.get(moduleId) ?? null;
  }

  /**
   * @description Executes findByIdAsync operation.
   */
  async findByIdAsync(moduleId: string): Promise<PlatformModuleStateRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_features_overview_records WHERE deleted_at IS NULL AND module_id = $1 LIMIT 1`,
          [moduleId],
        )) as Array<{ payload: PlatformModuleStateRecord }>;
        return rows[0]?.payload ?? null;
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
    return this.records.get(moduleId) ?? null;
  }

  /**
   * @description Executes all operation.
   */
  all(): readonly PlatformModuleStateRecord[] {
    this.assertReadableSource();
    return Array.from(this.records.values());
  }

  /**
   * @description Executes allAsync operation.
   */
  async allAsync(): Promise<readonly PlatformModuleStateRecord[]> {
    return this.loadAllRecords();
  }

  /**
   * @description Executes list operation.
   */
  list(filters: { search?: string; category?: string }): readonly PlatformModuleStateRecord[] {
    this.assertReadableSource();
    return this.filterRows(Array.from(this.records.values()), filters);
  }

  /**
   * @description Executes listAsync operation.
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
