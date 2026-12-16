// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-overview (search/CRUD/audit/outbox).
// FLOW: Services -> SuperadminSubscriptionsOverviewSearchRepository -> PostgreSQL (superadmin_subscriptions_overview_records, superadmin_subscriptions_overview_history, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminSubscriptionsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import type {
  OverviewMutationCommitParams,
  OverviewQueryStoragePort,
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(meta: { roleId?: string; requestId?: string; ipAddress?: string | null }): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSubscriptionsOverviewSearchRepository
  implements OverviewQueryStoragePort
{
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSubscriptionsOverviewInternalException(
      'SUBSCRIPTIONS.OVERVIEW.DATASOURCE_UNAVAILABLE',
    );
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  private async loadAllRecords(): Promise<readonly SuperadminSubscriptionViewRecord[]> {
    const ds = this.assertReadableSource();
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

  async save(record: SuperadminSubscriptionViewRecord): Promise<void> {
    const ds = this.assertReadableSource();
    try {
      await ds.query(
        `INSERT INTO public.superadmin_subscriptions_overview_records (id, payload, updated_at, deleted_at)
         VALUES ($1, $2::jsonb, NOW(), NULL)
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
        [record.id, JSON.stringify(record)],
      );
    } catch (err) {
      if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
      throw new SuperadminSubscriptionsOverviewInternalException(
        'SUBSCRIPTIONS.OVERVIEW.PERSIST_FAILED',
      );
    }
  }

  async appendHistory(entry: SuperadminSubscriptionHistoryEntry): Promise<void> {
    const ds = this.assertReadableSource();
    try {
      await ds.query(
        `INSERT INTO public.superadmin_subscriptions_overview_history (id, subscription_id, occurred_at, payload)
         VALUES ($1, $2, $3::timestamptz, $4::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        [entry.id, entry.subscriptionId, entry.occurredAt, JSON.stringify(entry)],
      );
    } catch (err) {
      if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
      throw new SuperadminSubscriptionsOverviewInternalException(
        'SUBSCRIPTIONS.OVERVIEW.HISTORY_PERSIST_FAILED',
      );
    }
  }

  /**
   * @description Atomically persists subscription state, lifecycle history, audit log, and outbox event in PostgreSQL.
   */
  async commitMutationWithHistoryAsync(params: OverviewMutationCommitParams): Promise<void> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_subscriptions_overview_records (id, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [params.record.id, JSON.stringify(params.record)],
        );

        await tx.query(
          `INSERT INTO public.superadmin_subscriptions_overview_history (id, subscription_id, occurred_at, payload)
           VALUES ($1, $2, $3::timestamptz, $4::jsonb)
           ON CONFLICT (id) DO NOTHING`,
          [
            params.history.id,
            params.history.subscriptionId,
            params.history.occurredAt,
            JSON.stringify(params.history),
          ],
        );

        const auditableActorId = await this.resolveAuditableActorId(tx, params.actor.actorId);
        const auditMeta = normalizeAuditMeta({
          roleId: params.actor.roleId,
          requestId: params.actor.requestId,
          ipAddress: params.actor.ipAddress,
        });

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
             'SUBSCRIPTION_OVERVIEW', $5, $6::uuid, $7::jsonb, $8::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            auditMeta.actorRole,
            params.operation,
            params.record.id,
            auditMeta.requestId,
            JSON.stringify(params.auditPayload),
            auditMeta.ipAddress,
          ],
        );

        const outboxAggregateId = UUID_REGEX.test(params.record.id)
          ? params.record.id
          : auditableActorId ?? randomUUID();

        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            params.eventType,
            outboxAggregateId,
            JSON.stringify({ resourceId: params.record.id, actorId: params.actor.actorId, ...params.auditPayload }),
          ],
        );
      });
    } catch (err) {
      if (err instanceof SuperadminSubscriptionsOverviewInternalException) throw err;
      throw new SuperadminSubscriptionsOverviewInternalException(
        'SUBSCRIPTIONS.OVERVIEW.PERSIST_FAILED',
      );
    }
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
    allSummaryItems: readonly SuperadminSubscriptionViewRecord[];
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
      allSummaryItems: allRows,
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }

  async findById(id: string): Promise<SuperadminSubscriptionViewRecord | null> {
    const ds = this.assertReadableSource();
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

  async listHistory(
    subscriptionId: string,
    limit: number,
  ): Promise<readonly SuperadminSubscriptionHistoryEntry[]> {
    const ds = this.assertReadableSource();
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

  /**
   * Lists active platform SaaS plans from PostgreSQL for subscription creation & plan selection.
   */
  async listPlansCatalogAsync(): Promise<readonly Record<string, unknown>[]> {
    const ds = this.assertReadableSource();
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
