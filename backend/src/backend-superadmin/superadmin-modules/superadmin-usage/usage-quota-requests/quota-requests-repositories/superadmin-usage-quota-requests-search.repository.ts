// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { QuotaRequestRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

/**
 * superadmin-usage-quota-requests-search.repository implementation.
 */
@Injectable()
export class SuperadminUsageQuotaRequestsSearchRepository {
  private readonly records = new Map<string, QuotaRequestRecord>();

  seed(items: readonly QuotaRequestRecord[]): void {
    this.records.clear();
    for (const item of items) {
      this.records.set(item.id, item);
    }
  }

  save(record: QuotaRequestRecord): void {
    this.records.set(record.id, record);
  }

  findById(id: string): QuotaRequestRecord | null {
    return this.records.get(id) ?? null;
  }

  all(): readonly QuotaRequestRecord[] {
    return Array.from(this.records.values());
  }

  list(status?: string): readonly QuotaRequestRecord[] {
    const all = this.all();
    if (!status || status === 'ALL') return all;
    return all.filter((r) => r.status === status);
  }
}
