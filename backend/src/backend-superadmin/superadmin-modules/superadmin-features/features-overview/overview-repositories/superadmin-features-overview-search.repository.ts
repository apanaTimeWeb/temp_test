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
    const ds = this.assertReadableSource();
    if (!ds) {
      return [];
    }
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
