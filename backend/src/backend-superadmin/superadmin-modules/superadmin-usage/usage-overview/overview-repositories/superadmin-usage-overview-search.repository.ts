// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for usage-overview (SQL filtering & pagination).
// FLOW: UsageOverview Query Services -> SuperadminUsageOverviewSearchRepository -> PostgreSQL (superadmin_usage_overview_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminUsageOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import type {
  LibraryUsageRecord,
  UsageOverviewListQueryFilters,
  UsageOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

const METRIC_JSON_KEYS = [
  'branchUsage',
  'adminUsage',
  'staffUsage',
  'memberUsage',
  'storageUsage',
  'smsUsage',
  'whatsappUsage',
  'emailUsage',
  'apiUsage',
  'exportUsage',
  'backupUsage',
  'fileUploadUsage',
] as const;

@Injectable()
export class SuperadminUsageOverviewSearchRepository implements UsageOverviewRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminUsageOverviewInternalException('USAGE.OVERVIEW.DATASOURCE_UNAVAILABLE');
  }

  async allAsync(): Promise<readonly LibraryUsageRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_usage_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: LibraryUsageRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      if (error instanceof SuperadminUsageOverviewInternalException) throw error;
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async findByIdAsync(libraryId: string): Promise<LibraryUsageRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_usage_overview_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [libraryId],
      )) as Array<{ payload: LibraryUsageRecord }>;
      return rows[0]?.payload ?? null;
    } catch (error) {
      if (error instanceof SuperadminUsageOverviewInternalException) throw error;
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async listAsync(filters: UsageOverviewListQueryFilters): Promise<{
    items: readonly LibraryUsageRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const ds = this.assertReadableSource();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: unknown[] = [];

    const search = filters.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(id ILIKE ${p} OR COALESCE(payload->>'name', '') ILIKE ${p} OR COALESCE(payload->>'planName', '') ILIKE ${p})`,
      );
    }

    const planTier = filters.planTier?.trim();
    if (planTier && planTier.toUpperCase() !== 'ALL') {
      params.push(`%${planTier}%`);
      conditions.push(`COALESCE(payload->>'planName', '') ILIKE $${params.length}`);
    }

    const policy = filters.overagePolicy?.trim();
    if (policy && policy !== 'ALL') {
      params.push(policy);
      conditions.push(`payload->>'overagePolicy' = $${params.length}`);
    }

    if (typeof filters.hasPendingRequest === 'boolean') {
      params.push(filters.hasPendingRequest);
      conditions.push(`COALESCE((payload->>'hasPendingRequest')::boolean, false) = $${params.length}`);
    }

    const severity = filters.severity?.trim();
    if (severity && severity !== 'ALL') {
      params.push(severity);
      const p = `$${params.length}`;
      const statusChecks = METRIC_JSON_KEYS.map(
        (key) => `COALESCE(payload->'${key}'->>'status', '') = ${p}`,
      ).join(' OR ');
      conditions.push(`(${statusChecks})`);
    }

    const whereClause = conditions.join(' AND ');
    const offset = (filters.page - 1) * filters.limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total FROM public.superadmin_usage_overview_records WHERE ${whereClause}`,
        params,
      )) as Array<{ total: number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const pageParams = [...params, filters.limit, offset];
      const itemRows = (await ds.query(
        `SELECT payload
         FROM public.superadmin_usage_overview_records
         WHERE ${whereClause}
         ORDER BY updated_at DESC, id ASC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      )) as Array<{ payload: LibraryUsageRecord }>;

      return {
        items: itemRows.map((row) => row.payload),
        total,
        page: filters.page,
        limit: filters.limit,
      };
    } catch (error) {
      if (error instanceof SuperadminUsageOverviewInternalException) throw error;
      throw new SuperadminUsageOverviewInternalException(
        `USAGE.OVERVIEW.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
