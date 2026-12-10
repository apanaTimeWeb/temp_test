// RESPONSIBILITY: Persistence layer for subscriptions-overview (search): parameterized data access on superadmin_subscriptions_overview_records, superadmin_subscriptions_overview_history; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionHistoryService | SuperadminSubscriptionsOverviewSubscriptionListQueryService | +2 more -> SuperadminSubscriptionsOverviewSearchRepository -> PostgreSQL (superadmin_subscriptions_overview_records, superadmin_subscriptions_overview_history)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic search + DDL bootstrap repository within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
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
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_subscriptions_overview_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_subscriptions_overview_history (
        id TEXT PRIMARY KEY,
        subscription_id TEXT NOT NULL,
        occurred_at TIMESTAMPTZ NOT NULL,
        payload JSONB NOT NULL
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_subscriptions_overview_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_subscriptions_overview_history ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  private async loadAllRecords(): Promise<readonly SuperadminSubscriptionViewRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: SuperadminSubscriptionViewRecord }>;
      if (rows.length > 0) {
        return rows.map((r) => r.payload);
      }
      if (this.records.size > 0) {
        for (const rec of this.records.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_subscriptions_overview_records (id, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (id) DO NOTHING`,
            [rec.id, JSON.stringify(rec)],
          );
        }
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
  }

  /**
   * @description Executes save operation.
   * @returns Promise resolving to the operation result.
   */
  async save(record: SuperadminSubscriptionViewRecord): Promise<void> {
    this.records.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_subscriptions_overview_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
    }
  }

  /**
   * @description Executes appendHistory operation.
   * @returns Promise resolving to the operation result.
   */
  async appendHistory(entry: SuperadminSubscriptionHistoryEntry): Promise<void> {
    const list = this.historyBySubscription.get(entry.subscriptionId) ?? [];
    list.unshift(entry);
    this.historyBySubscription.set(entry.subscriptionId, list);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_subscriptions_overview_history (id, subscription_id, occurred_at, payload)
         VALUES ($1, $2, $3::timestamptz, $4::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        [entry.id, entry.subscriptionId, entry.occurredAt, JSON.stringify(entry)],
      );
    }
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly SuperadminSubscriptionViewRecord[] {
    return Array.from(this.records.values());
  }

  /**
   * @description Executes allAsync operation.
   * @returns Promise resolving to the operation result.
   */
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

  /**
   * @description Executes findById operation.
   * @returns Promise resolving to the operation result.
   */
  async findById(id: string): Promise<SuperadminSubscriptionViewRecord | null> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: SuperadminSubscriptionViewRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.records.get(id) ?? null;
  }

  async listHistory(
    subscriptionId: string,
    limit: number,
  ): Promise<readonly SuperadminSubscriptionHistoryEntry[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_subscriptions_overview_history WHERE deleted_at IS NULL AND subscription_id = $1 ORDER BY occurred_at DESC LIMIT $2`,
        [subscriptionId, limit],
      )) as Array<{ payload: SuperadminSubscriptionHistoryEntry }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
    }
    const entries = this.historyBySubscription.get(subscriptionId) ?? [];
    return entries.slice(0, limit);
  }
}
