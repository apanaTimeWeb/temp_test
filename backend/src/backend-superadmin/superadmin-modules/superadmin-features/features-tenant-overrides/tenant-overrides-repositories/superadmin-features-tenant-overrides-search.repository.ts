// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { TenantModuleOverrideRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

/**
 * superadmin-features-tenant-overrides-search.repository implementation.
 */
@Injectable()
export class SuperadminFeaturesTenantOverridesSearchRepository {
  private readonly records = new Map<string, TenantModuleOverrideRecord>();

  seed(items: readonly TenantModuleOverrideRecord[]): void {
    this.records.clear();
    for (const item of items) {
      this.records.set(item.id, item);
    }
  }

  save(record: TenantModuleOverrideRecord): void {
    this.records.set(record.id, record);
  }

  deleteById(id: string): boolean {
    return this.records.delete(id);
  }

  findById(id: string): TenantModuleOverrideRecord | null {
    return this.records.get(id) ?? null;
  }

  list(tenantId?: string): readonly TenantModuleOverrideRecord[] {
    const all = Array.from(this.records.values());
    if (!tenantId) return all;
    return all.filter((r) => r.tenantId === tenantId);
  }
}
