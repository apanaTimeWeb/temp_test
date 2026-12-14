// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-overview (search) (Option B: schema via TypeORM migration).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionHistoryService | SuperadminSubscriptionsOverviewSubscriptionListQueryService | +2 more -> SuperadminSubscriptionsOverviewSearchRepository -> PostgreSQL (superadmin_subscriptions_overview_records, superadmin_subscriptions_overview_history)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSubscriptionsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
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
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSubscriptionsOverviewInternalException(
      'SUBSCRIPTIONS.OVERVIEW.DATASOURCE_UNAVAILABLE',
    );
  }

  private async loadAllRecords(): Promise<readonly SuperadminSubscriptionViewRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
        )) as Array<{ payload: SuperadminSubscriptionViewRecord }>;
        return rows.map((r) => r.payload);
      } catch (err) {
        if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
        throw new SuperadminSubscriptionsOverviewInternalException(
          'SUBSCRIPTIONS.OVERVIEW.QUERY_FAILED',
        );
      }
    }
    return Array.from(this.records.values());
  }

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
    this.seeded = true;
  }

  async save(record: SuperadminSubscriptionViewRecord): Promise<void> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_subscriptions_overview_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        return;
      } catch (err) {
        if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
        throw new SuperadminSubscriptionsOverviewInternalException(
          'SUBSCRIPTIONS.OVERVIEW.PERSIST_FAILED',
        );
      }
    }
    this.records.set(record.id, record);
  }

  async appendHistory(entry: SuperadminSubscriptionHistoryEntry): Promise<void> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_subscriptions_overview_history (id, subscription_id, occurred_at, payload)
           VALUES ($1, $2, $3::timestamptz, $4::jsonb)
           ON CONFLICT (id) DO NOTHING`,
          [entry.id, entry.subscriptionId, entry.occurredAt, JSON.stringify(entry)],
        );
        return;
      } catch (err) {
        if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
        throw new SuperadminSubscriptionsOverviewInternalException(
          'SUBSCRIPTIONS.OVERVIEW.HISTORY_PERSIST_FAILED',
        );
      }
    }
    const list = this.historyBySubscription.get(entry.subscriptionId) ?? [];
    list.unshift(entry);
    this.historyBySubscription.set(entry.subscriptionId, list);
  }

  all(): readonly SuperadminSubscriptionViewRecord[] {
    return Array.from(this.records.values());
  }

  async allAsync(): Promise<readonly SuperadminSubscriptionViewRecord[]> {
    return this.loadAllRecords();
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

    const allRows = await this.loadAllRecords();
    const filtered = allRows.filter((item) => {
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
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
          [id],
        )) as Array<{ payload: SuperadminSubscriptionViewRecord }>;
        return rows[0]?.payload ?? null;
      } catch (err) {
        if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
        throw new SuperadminSubscriptionsOverviewInternalException(
          'SUBSCRIPTIONS.OVERVIEW.QUERY_FAILED',
        );
      }
    }
    return this.records.get(id) ?? null;
  }

  async listHistory(
    subscriptionId: string,
    limit: number,
  ): Promise<readonly SuperadminSubscriptionHistoryEntry[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_subscriptions_overview_history WHERE deleted_at IS NULL AND subscription_id = $1 ORDER BY occurred_at DESC LIMIT $2`,
          [subscriptionId, limit],
        )) as Array<{ payload: SuperadminSubscriptionHistoryEntry }>;
        return rows.map((r) => r.payload);
      } catch (err) {
        if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
        throw new SuperadminSubscriptionsOverviewInternalException(
          'SUBSCRIPTIONS.OVERVIEW.HISTORY_QUERY_FAILED',
        );
      }
    }
    const entries = this.historyBySubscription.get(subscriptionId) ?? [];
    return entries.slice(0, limit);
  }

  /**
   * Lists active platform SaaS plans from PostgreSQL for subscription creation & plan selection.
   */
  async listPlansCatalogAsync(): Promise<readonly Record<string, unknown>[]> {
    const ds = this.assertReadableSource();
    if (!ds) {
      return [];
    }
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, name, currency, monthly_minor, yearly_minor, half_yearly_minor,
                branch_limit, member_limit, admin_limit, staff_limit, tier_type, is_popular, active
         FROM public.superadmin_saas_plans
         WHERE deleted_at IS NULL AND active = TRUE
         ORDER BY monthly_minor ASC, name ASC
         LIMIT 100`,
      )) as Array<Record<string, unknown>>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? ''),
        planName: String(row.name ?? ''),
        tierType: String(row.tier_type ?? 'STARTER'),
        currency: String(row.currency ?? 'INR'),
        monthlyPriceMinor: Number(row.monthly_minor ?? 0),
        monthlyPrice: Math.round(Number(row.monthly_minor ?? 0) / 100),
        yearlyPriceMinor: row.yearly_minor !== null && row.yearly_minor !== undefined ? Number(row.yearly_minor) : null,
        halfYearlyPriceMinor:
          row.half_yearly_minor !== null && row.half_yearly_minor !== undefined ? Number(row.half_yearly_minor) : null,
        branchLimit: Number(row.branch_limit ?? 1),
        maxBranches: Number(row.branch_limit ?? 1),
        memberLimit: row.member_limit !== null && row.member_limit !== undefined ? Number(row.member_limit) : null,
        adminLimit: row.admin_limit !== null && row.admin_limit !== undefined ? Number(row.admin_limit) : null,
        staffLimit: row.staff_limit !== null && row.staff_limit !== undefined ? Number(row.staff_limit) : null,
        isPopular: Boolean(row.is_popular),
        active: Boolean(row.active),
      }));
    } catch (err) {
      if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
      throw new SuperadminSubscriptionsOverviewInternalException('SUBSCRIPTIONS.OVERVIEW.PLANS_QUERY_FAILED');
    }
  }
}
