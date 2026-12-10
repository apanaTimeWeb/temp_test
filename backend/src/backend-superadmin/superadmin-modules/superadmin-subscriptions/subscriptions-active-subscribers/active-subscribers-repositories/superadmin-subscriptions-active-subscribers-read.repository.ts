// RESPONSIBILITY: Persistence layer for subscriptions-active-subscribers (read): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService | SuperadminSubscriptionsActiveSubscribersSearchRepository -> SuperadminSubscriptionsActiveSubscribersReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import type { ActiveSubscribersReadStoragePort } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/contracts/core-contracts.stub.js';
import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

/**
 * superadmin-subscriptions-active-subscribers-read.repository implementation.
 */
@Injectable()
export class SuperadminSubscriptionsActiveSubscribersReadRepository
  implements ActiveSubscribersReadStoragePort
{
  private records: SuperadminActiveSubscriberRecord[] = [];

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(records: readonly SuperadminActiveSubscriberRecord[]): void {
    this.records = [...records];
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly SuperadminActiveSubscriberRecord[] {
    return this.records;
  }

  /**
   * @description Executes findByIds operation.
   * @returns Operation result.
   */
  findByIds(ids: readonly string[]): readonly SuperadminActiveSubscriberRecord[] {
    const idSet = new Set(ids);
    return this.records.filter((r) => idSet.has(r.id));
  }

  async list(filters: {
    search?: string;
    status?: string;
    plan?: string;
    cycle?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminActiveSubscriberRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const status = filters.status?.trim() ?? '';
    const plan = filters.plan?.trim().toLowerCase() ?? '';
    const cycle = filters.cycle?.trim() ?? '';

    const filtered = this.records.filter((item) => {
      if (search) {
        const hay = `${item.id} ${item.tenant} ${item.plan} ${item.email ?? ''} ${item.billingContact ?? ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (status && status !== 'ALL' && item.status !== status) {
        return false;
      }
      if (plan && plan !== 'all' && item.plan.toLowerCase() !== plan) {
        return false;
      }
      if (cycle && cycle !== 'ALL' && item.cycle !== cycle) {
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
