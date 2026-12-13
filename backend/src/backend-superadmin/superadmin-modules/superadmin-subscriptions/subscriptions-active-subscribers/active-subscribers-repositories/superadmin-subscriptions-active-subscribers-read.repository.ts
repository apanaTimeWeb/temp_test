// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-active-subscribers (read): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService | SuperadminSubscriptionsActiveSubscribersSearchRepository -> SuperadminSubscriptionsActiveSubscribersReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminActiveSubscribersInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import type { ActiveSubscribersReadStoragePort } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/contracts/core-contracts.stub.js';
import type {
  ActiveSubscriberCycle,
  ActiveSubscriberPaymentStatus,
  SuperadminActiveSubscriberRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

function mapPayloadToSubscriber(p: Record<string, unknown>): SuperadminActiveSubscriberRecord {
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
}

/**
 * superadmin-subscriptions-active-subscribers-read.repository implementation.
 */
@Injectable()
export class SuperadminSubscriptionsActiveSubscribersReadRepository
  implements ActiveSubscribersReadStoragePort
{
  private records: SuperadminActiveSubscriberRecord[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminActiveSubscribersInternalException(
      'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.DATASOURCE_UNAVAILABLE',
    );
  }

  /**
   * @description Seeds subscriber records strictly for offline unit test harnesses.
   */
  seed(records: readonly SuperadminActiveSubscriberRecord[]): void {
    this.records = [...records];
    this.seeded = true;
  }

  /**
   * @description Returns seeded subscriber records for offline unit test search helpers.
   */
  all(): readonly SuperadminActiveSubscriberRecord[] {
    return this.records;
  }

  /**
   * @description Returns seeded subscriber records matching the given IDs.
   */
  findByIds(ids: readonly string[]): readonly SuperadminActiveSubscriberRecord[] {
    const idSet = new Set(ids);
    return this.records.filter((r) => idSet.has(r.id));
  }

  /**
   * @description Queries subscriber records matching the given IDs from PostgreSQL (or seeded unit store).
   */
  async findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminActiveSubscriberRecord[]> {
    if (ids.length === 0) return [];
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const dbRows = (await ds.query(
          `SELECT payload FROM public.superadmin_subscriptions_overview_records
           WHERE deleted_at IS NULL AND id = ANY($1::text[])`,
          [ids],
        )) as Array<{ payload?: Record<string, unknown> }>;
        return dbRows
          .map((row) => row.payload)
          .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
          .map(mapPayloadToSubscriber);
      } catch (err) {
        if (err instanceof SuperadminActiveSubscribersInternalException) throw err;
        throw new SuperadminActiveSubscribersInternalException(
          'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED',
        );
      }
    }
    return this.findByIds(ids);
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
    const ds = this.assertReadableSource();
    const search = filters.search?.trim().toLowerCase() ?? '';
    const status = filters.status?.trim() ?? '';
    const plan = filters.plan?.trim().toLowerCase() ?? '';
    const cycle = filters.cycle?.trim() ?? '';

    let sourceRecords: readonly SuperadminActiveSubscriberRecord[] = this.records;
    if (ds) {
      try {
        const dbRows = (await ds.query(
          `SELECT payload FROM public.superadmin_subscriptions_overview_records
           WHERE deleted_at IS NULL
           ORDER BY updated_at DESC, id DESC`,
        )) as Array<{ payload?: Record<string, unknown> }>;
        sourceRecords = dbRows
          .map((row) => row.payload)
          .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
          .map(mapPayloadToSubscriber);
      } catch (err) {
        if (err instanceof SuperadminActiveSubscribersInternalException) throw err;
        throw new SuperadminActiveSubscribersInternalException(
          'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED',
        );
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
