// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for usage-overview (SQL filtering & parallel pagination).
// FLOW: UsageOverview Query Services -> SuperadminUsageOverviewSearchRepository -> helpers -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminUsageOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import {
  USAGE_SELECT_COLUMNS,
  buildUsageFilterClause,
  mapUsagePgError,
  mapUsageRow,
  type UsageOverviewRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.helpers.js';
import type {
  LibraryUsageRecord,
  UsageOverviewListQueryFilters,
  UsageOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

@Injectable()
export class SuperadminUsageOverviewSearchRepository implements UsageOverviewRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminUsageOverviewInternalException('USAGE.OVERVIEW.DATASOURCE_UNAVAILABLE');
  }

  async allAsync(): Promise<readonly LibraryUsageRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${USAGE_SELECT_COLUMNS} FROM public.superadmin_usage_overview_records
         WHERE deleted_at IS NULL ORDER BY updated_at DESC, id ASC`,
      )) as UsageOverviewRow[];
      return rows.map((r) => mapUsageRow(r));
    } catch (error) {
      mapUsagePgError(error);
    }
  }

  async findByIdAsync(libraryId: string): Promise<LibraryUsageRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${USAGE_SELECT_COLUMNS} FROM public.superadmin_usage_overview_records
         WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [libraryId],
      )) as UsageOverviewRow[];
      return rows[0] ? mapUsageRow(rows[0]) : null;
    } catch (error) {
      mapUsagePgError(error);
    }
  }

  async listAsync(filters: UsageOverviewListQueryFilters): Promise<{
    items: readonly LibraryUsageRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const ds = this.assertReadableSource();
    const { whereClause, params } = buildUsageFilterClause(filters);
    const offset = (filters.page - 1) * filters.limit;

    try {
      const [countRows, itemRows] = (await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS total FROM public.superadmin_usage_overview_records WHERE ${whereClause}`, params),
        ds.query(
          `SELECT ${USAGE_SELECT_COLUMNS} FROM public.superadmin_usage_overview_records
           WHERE ${whereClause} ORDER BY updated_at DESC, id ASC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
          [...params, filters.limit, offset],
        ),
      ])) as [Array<{ total: number }>, UsageOverviewRow[]];

      return {
        items: itemRows.map((row) => mapUsageRow(row)),
        total: Number(countRows[0]?.total ?? 0),
        page: filters.page,
        limit: filters.limit,
      };
    } catch (error) {
      mapUsagePgError(error);
    }
  }
}
