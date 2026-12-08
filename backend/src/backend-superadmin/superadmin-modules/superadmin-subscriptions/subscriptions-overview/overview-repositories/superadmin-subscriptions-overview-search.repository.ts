// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { OverviewQueryStoragePort } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/contracts/core-contracts.stub.js';
import type {
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

/**
 * superadmin-subscriptions-overview-search.repository implementation.
 */
@Injectable()
export class SuperadminSubscriptionsOverviewSearchRepository
  implements OverviewQueryStoragePort
{
  private readonly records = new Map<string, SuperadminSubscriptionViewRecord>();
  private readonly historyBySubscription = new Map<string, SuperadminSubscriptionHistoryEntry[]>();

  seed(
    records: readonly SuperadminSubscriptionViewRecord[],
    history: readonly SuperadminSubscriptionHistoryEntry[] = [],
  ): void {
    this.records.clear();
    this.historyBySubscription.clear();
    for (const item of records) {
      this.records.set(item.id, item);
    }
    for (const entry of history) {
      const list = this.historyBySubscription.get(entry.subscriptionId) ?? [];
      list.push(entry);
      this.historyBySubscription.set(entry.subscriptionId, list);
    }
  }

  save(record: SuperadminSubscriptionViewRecord): void {
    this.records.set(record.id, record);
  }

  appendHistory(entry: SuperadminSubscriptionHistoryEntry): void {
    const list = this.historyBySubscription.get(entry.subscriptionId) ?? [];
    list.unshift(entry);
    this.historyBySubscription.set(entry.subscriptionId, list);
  }

  all(): readonly SuperadminSubscriptionViewRecord[] {
    return Array.from(this.records.values());
  }

  async list(filters: {
    search?: string;
    status?: string;
    cycle?: string;
    plan?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminSubscriptionViewRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const status = filters.status?.trim().toLowerCase() ?? '';
    const cycle = filters.cycle?.trim().toLowerCase() ?? '';
    const plan = filters.plan?.trim().toLowerCase() ?? '';

    const filtered = Array.from(this.records.values()).filter((item) => {
      if (search) {
        const hay = `${item.id} ${item.libraryName} ${item.planName}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (status && status !== 'all') {
        if (
          item.status.toLowerCase() !== status &&
          item.displayStatus.toLowerCase() !== status
        ) {
          return false;
        }
      }
      if (cycle && cycle !== 'all') {
        if (
          item.billingCycle.toLowerCase() !== cycle &&
          item.displayCycle.toLowerCase() !== cycle
        ) {
          return false;
        }
      }
      if (plan && plan !== 'all') {
        if (
          item.planName.toLowerCase() !== plan &&
          item.planId.toLowerCase() !== plan
        ) {
          return false;
        }
      }
      return true;
    });

    const start = (filters.page - 1) * filters.limit;
    const items = filtered.slice(start, start + filters.limit);

    return {
      items,
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }

  async findById(id: string): Promise<SuperadminSubscriptionViewRecord | null> {
    return this.records.get(id) ?? null;
  }

  async listHistory(
    subscriptionId: string,
    limit: number,
  ): Promise<readonly SuperadminSubscriptionHistoryEntry[]> {
    const entries = this.historyBySubscription.get(subscriptionId) ?? [];
    return entries.slice(0, limit);
  }
}
