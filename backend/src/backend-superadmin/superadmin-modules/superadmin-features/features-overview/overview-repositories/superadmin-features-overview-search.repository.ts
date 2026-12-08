// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewSearchRepository {
  private readonly records = new Map<string, PlatformModuleStateRecord>();

  seed(records: readonly PlatformModuleStateRecord[]): void {
    this.records.clear();
    for (const mod of records) {
      this.records.set(mod.moduleId, mod);
    }
  }

  save(record: PlatformModuleStateRecord): void {
    this.records.set(record.moduleId, record);
  }

  findById(moduleId: string): PlatformModuleStateRecord | null {
    return this.records.get(moduleId) ?? null;
  }

  all(): readonly PlatformModuleStateRecord[] {
    return Array.from(this.records.values());
  }

  list(filters: { search?: string; category?: string }): readonly PlatformModuleStateRecord[] {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const category = filters.category?.trim().toLowerCase() ?? '';
    return Array.from(this.records.values()).filter((mod) => {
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
