// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

/**
 * superadmin-usage-overview-search.repository implementation.
 */
@Injectable()
export class SuperadminUsageOverviewSearchRepository {
  private readonly records = new Map<string, LibraryUsageRecord>();

  seed(records: readonly LibraryUsageRecord[]): void {
    this.records.clear();
    for (const item of records) {
      this.records.set(item.id, item);
    }
  }

  all(): readonly LibraryUsageRecord[] {
    return Array.from(this.records.values());
  }

  findById(libraryId: string): LibraryUsageRecord | null {
    return this.records.get(libraryId) ?? null;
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
    const search = filters.search?.trim().toLowerCase() ?? '';
    const policy = filters.overagePolicy?.trim() ?? '';

    const filtered = Array.from(this.records.values()).filter((lib) => {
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
