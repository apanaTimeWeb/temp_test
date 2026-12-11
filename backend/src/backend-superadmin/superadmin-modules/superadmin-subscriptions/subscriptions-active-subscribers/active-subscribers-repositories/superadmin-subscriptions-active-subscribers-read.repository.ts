// RESPONSIBILITY: Persistence layer for subscriptions-active-subscribers (read): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService | SuperadminSubscriptionsActiveSubscribersSearchRepository -> SuperadminSubscriptionsActiveSubscribersReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { ActiveSubscribersReadStoragePort } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/contracts/core-contracts.stub.js';
import type {
  ActiveSubscriberCycle,
  ActiveSubscriberPaymentStatus,
  SuperadminActiveSubscriberRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

/**
 * superadmin-subscriptions-active-subscribers-read.repository implementation.
 */
@Injectable()
export class SuperadminSubscriptionsActiveSubscribersReadRepository
  implements ActiveSubscribersReadStoragePort
{
  private records: SuperadminActiveSubscriberRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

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

    let sourceRecords: readonly SuperadminActiveSubscriberRecord[] = this.records;
    if (this.dataSource?.isInitialized) {
      try {
        const dbRows = (await this.dataSource.query(
          `SELECT payload FROM public.superadmin_subscriptions_overview_records
           WHERE deleted_at IS NULL
           ORDER BY updated_at DESC, id DESC`,
        )) as Array<{ payload?: Record<string, unknown> }>;
        if (Array.isArray(dbRows) && dbRows.length > 0) {
          sourceRecords = dbRows
            .map((row) => row.payload)
            .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
            .map((p) => {
              const rawStatus = String(p.status ?? 'Active').toUpperCase();
              const statusMap: Record<string, ActiveSubscriberPaymentStatus> = {
                ACTIVE: 'Paid',
                PAID: 'Paid',
                TRIAL: 'Due Soon',
                'DUE SOON': 'Due Soon',
                GRACE_PERIOD: 'Due Soon',
                'GRACE PERIOD': 'Due Soon',
                PAST_DUE: 'Overdue',
                'PAST DUE': 'Overdue',
                OVERDUE: 'Overdue',
                SUSPENDED: 'Overdue',
                CANCELLED: 'Overdue',
                EXPIRED: 'Overdue',
              };
              const cycleRaw = String(p.cycle ?? 'Monthly').toUpperCase();
              const cycle: ActiveSubscriberCycle = cycleRaw === 'YEARLY' ? 'Yearly' : 'Monthly';
              return {
                id: String(p.id ?? ''),
                tenant: String(p.tenant ?? 'Library Account'),
                email: p.email ? String(p.email) : undefined,
                phone: p.phone ? String(p.phone) : undefined,
                plan: String(p.plan ?? 'Starter'),
                cycle,
                status: statusMap[rawStatus] ?? 'Paid',
                mrr: Number(p.mrr ?? 0),
              };
            });
        }
      } catch {
        // Fallback to in-memory records when table is absent in unit environments
      }
    }

    const filtered = sourceRecords.filter((item) => {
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
