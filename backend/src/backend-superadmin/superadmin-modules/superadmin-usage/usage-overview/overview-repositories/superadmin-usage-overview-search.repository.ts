// RESPONSIBILITY: Persistence layer for usage-overview (search): parameterized data access on superadmin_usage_overview_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminUsageOverviewAnalyticsRepository | SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewSystemUsageSummaryQueryService | SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewSearchRepository -> PostgreSQL (superadmin_usage_overview_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminUsageOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

/**
 * superadmin-usage-overview-search.repository implementation.
 */
@Injectable()
export class SuperadminUsageOverviewSearchRepository {
  private readonly records = new Map<string, LibraryUsageRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async loadAllRecords(): Promise<readonly LibraryUsageRecord[]> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return Array.from(this.records.values());
      }
      throw new SuperadminUsageOverviewInternalException('USAGE.OVERVIEW.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_usage_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: LibraryUsageRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(records: readonly LibraryUsageRecord[]): void {
    this.records.clear();
    for (const item of records) {
      this.records.set(item.id, item);
    }
    this.seeded = true;
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly LibraryUsageRecord[] {
    return Array.from(this.records.values());
  }

  /**
   * @description Executes allAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async allAsync(): Promise<readonly LibraryUsageRecord[]> {
    return this.loadAllRecords();
  }

  /**
   * @description Executes findById operation.
   * @returns Operation result.
   */
  findById(libraryId: string): LibraryUsageRecord | null {
    return this.records.get(libraryId) ?? null;
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(libraryId: string): Promise<LibraryUsageRecord | null> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.records.get(libraryId) ?? null;
      }
      throw new SuperadminUsageOverviewInternalException('USAGE.OVERVIEW.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_usage_overview_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [libraryId],
      )) as Array<{ payload: LibraryUsageRecord }>;
      return rows[0]?.payload ?? null;
    } catch (error) {
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  list(filters: {
    search?: string;
    overagePolicy?: string;
    hasPendingRequest?: boolean;
    page: number;
    limit: number;
  }): {
    items: readonly LibraryUsageRecord[];
    total: number;
    page: number;
    limit: number;
  } {
    return this.filterSlice(Array.from(this.records.values()), filters);
  }

  async listAsync(filters: {
    search?: string;
    overagePolicy?: string;
    hasPendingRequest?: boolean;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly LibraryUsageRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.filterSlice(await this.loadAllRecords(), filters);
  }

  private filterSlice(
    rows: readonly LibraryUsageRecord[],
    filters: {
      search?: string;
      overagePolicy?: string;
      hasPendingRequest?: boolean;
      page: number;
      limit: number;
    },
  ) {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const policy = filters.overagePolicy?.trim() ?? '';

    const filtered = rows.filter((lib) => {
      if (search) {
        const hay = `${lib.id} ${lib.name} ${lib.planName}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (policy && policy !== 'ALL' && lib.overagePolicy !== policy) return false;
      if (
        typeof filters.hasPendingRequest === 'boolean' &&
        lib.hasPendingRequest !== filters.hasPendingRequest
      ) {
        return false;
      }
      return true;
    });

    const start = (filters.page - 1) * filters.limit;
    return {
      items: filtered.slice(start, start + filters.limit),
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }
}
