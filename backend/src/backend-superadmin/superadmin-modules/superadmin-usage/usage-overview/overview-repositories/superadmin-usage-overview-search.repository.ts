// RESPONSIBILITY: Live read-only PostgreSQL repository for usage-overview (real tenant counts vs SaaS plan limits).
// FLOW: UsageOverview Query Services -> SuperadminUsageOverviewSearchRepository -> live-sql.helper -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { getCoreLibraryStorageUsedBytes } from '@/core/storage/core-storage-quota.helper.js';

import { SuperadminUsageOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import {
  LIVE_USAGE_SELECT_SQL,
  mapLiveUsageRow,
  type LiveUsageSqlRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-live-sql.helper.js';
import { mapUsagePgError } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.helpers.js';
import type {
  LibraryUsageRecord,
  UsageOverviewListQueryFilters,
  UsageOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

function matchesSeverity(record: LibraryUsageRecord, severity: string): boolean {
  const metrics = [
    record.branchUsage,
    record.adminUsage,
    record.staffUsage,
    record.memberUsage,
    record.storageUsage,
    ...(record.seatUsage ? [record.seatUsage] : []),
    ...(record.lockerUsage ? [record.lockerUsage] : []),
  ];
  return metrics.some((m) => m.status === severity);
}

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
        `${LIVE_USAGE_SELECT_SQL}
         WHERE l.deleted_at IS NULL
         ORDER BY l.updated_at DESC, l.id ASC`,
      )) as LiveUsageSqlRow[];
      return Promise.all(
        rows.map(async (r) => mapLiveUsageRow(r, await getCoreLibraryStorageUsedBytes(String(r.id ?? '')))),
      );
    } catch (error) {
      mapUsagePgError(error);
    }
  }

  async findByIdAsync(libraryId: string): Promise<LibraryUsageRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `${LIVE_USAGE_SELECT_SQL}
         WHERE l.deleted_at IS NULL AND l.id = $1::uuid
         LIMIT 1`,
        [libraryId],
      )) as LiveUsageSqlRow[];
      if (!rows[0]) return null;
      return mapLiveUsageRow(rows[0], await getCoreLibraryStorageUsedBytes(String(rows[0].id ?? '')));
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
    const all = await this.allAsync();
    const search = filters.search?.trim().toLowerCase() ?? '';
    const planTier = filters.planTier?.trim().toLowerCase() ?? '';
    const policy = filters.overagePolicy?.trim() ?? '';
    const severity = filters.severity?.trim() ?? '';

    const filtered = all.filter((rec) => {
      if (search && !`${rec.id} ${rec.name} ${rec.planName}`.toLowerCase().includes(search)) return false;
      if (planTier && planTier !== 'all' && !rec.planName.toLowerCase().includes(planTier)) return false;
      if (policy && policy !== 'ALL' && rec.overagePolicy !== policy) return false;
      if (typeof filters.hasPendingRequest === 'boolean' && rec.hasPendingRequest !== filters.hasPendingRequest) {
        return false;
      }
      if (severity && severity !== 'ALL' && !matchesSeverity(rec, severity)) return false;
      return true;
    });

    const offset = (filters.page - 1) * filters.limit;
    return {
      items: filtered.slice(offset, offset + filters.limit),
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }
}
