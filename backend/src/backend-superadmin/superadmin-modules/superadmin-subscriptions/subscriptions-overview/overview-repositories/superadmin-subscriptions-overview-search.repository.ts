// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-overview (search/CRUD/audit/outbox).
// FLOW: Services -> SuperadminSubscriptionsOverviewSearchRepository -> PostgreSQL (superadmin_subscriptions_overview_records, superadmin_subscriptions_overview_history, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import {
  SuperadminSubscriptionsOverviewInternalException,
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import type {
  OverviewMutationCommitParams,
  OverviewQueryStoragePort,
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionPromotionQuote,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SUBSCRIPTION_SELECT_COLUMNS =
  'id, library_id, plan_id, library_name, plan_name, status, display_status, billing_cycle, display_cycle, mrr, recurring_amount_minor, currency, starts_at, expires_at, renewal_date, grace_period_days, auto_renewal, discount_percent, branches_count, revision, updated_at';

const HISTORY_SELECT_COLUMNS =
  'id, subscription_id, occurred_at, actor_id, operation, previous_status, next_status, reason, revision';

interface SubscriptionOverviewRow {
  readonly id: string;
  readonly library_id: string;
  readonly plan_id: string;
  readonly library_name: string;
  readonly plan_name: string;
  readonly status: SuperadminSubscriptionViewRecord['status'];
  readonly display_status: SuperadminSubscriptionViewRecord['displayStatus'];
  readonly billing_cycle: SuperadminSubscriptionViewRecord['billingCycle'];
  readonly display_cycle: SuperadminSubscriptionViewRecord['displayCycle'];
  readonly mrr: string | number;
  readonly recurring_amount_minor: string | null;
  readonly currency: string | null;
  readonly starts_at: Date | string | null;
  readonly expires_at: Date | string | null;
  readonly renewal_date: string | null;
  readonly grace_period_days: number | null;
  readonly auto_renewal: boolean;
  readonly discount_percent: string | number | null;
  readonly branches_count: number;
  readonly revision: number;
  readonly updated_at: Date | string;
}

interface SubscriptionHistoryRow {
  readonly id: string;
  readonly subscription_id: string;
  readonly occurred_at: Date | string;
  readonly actor_id: string;
  readonly operation: string;
  readonly previous_status: string | null;
  readonly next_status: string;
  readonly reason: string | null;
  readonly revision: number;
}

function toIsoNullable(value: Date | string | null | undefined): string | undefined {
  if (value == null) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapSubscriptionRow(row: SubscriptionOverviewRow): SuperadminSubscriptionViewRecord {
  const startsAt = toIsoNullable(row.starts_at);
  const expiresAt = toIsoNullable(row.expires_at);
  return {
    id: row.id,
    libraryId: row.library_id,
    planId: row.plan_id,
    libraryName: row.library_name,
    planName: row.plan_name,
    status: row.status,
    displayStatus: row.display_status,
    billingCycle: row.billing_cycle,
    displayCycle: row.display_cycle,
    mrr: Number(row.mrr ?? 0),
    recurringAmountMinor: row.recurring_amount_minor ?? null,
    currency: row.currency ?? null,
    startsAt: startsAt ?? new Date().toISOString(),
    expiresAt: expiresAt ?? null,
    renewalDate: row.renewal_date ?? null,
    gracePeriodDays: row.grace_period_days != null ? Number(row.grace_period_days) : null,
    autoRenewal: Boolean(row.auto_renewal),
    discountPercent: row.discount_percent != null ? Number(row.discount_percent) : null,
    branchesCount: Number(row.branches_count ?? 1),
    revision: Number(row.revision ?? 0),
    updatedAt: toIsoNullable(row.updated_at) ?? new Date().toISOString(),
  };
}

function mapHistoryRow(row: SubscriptionHistoryRow): SuperadminSubscriptionHistoryEntry {
  return {
    id: row.id,
    subscriptionId: row.subscription_id,
    occurredAt:
      row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
    actorId: row.actor_id,
    operation: row.operation as SuperadminSubscriptionHistoryEntry['operation'],
    previousStatus: row.previous_status as SuperadminSubscriptionHistoryEntry['previousStatus'],
    nextStatus: row.next_status as SuperadminSubscriptionHistoryEntry['nextStatus'],
    reason: row.reason ?? null,
    revision: Number(row.revision ?? 0),
  };
}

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
        `SELECT ${SUBSCRIPTION_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as SubscriptionOverviewRow[];
      return rows.map((r) => mapSubscriptionRow(r));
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
        `INSERT INTO public.superadmin_subscriptions_overview_records (
           id, library_id, plan_id, library_name, plan_name, status, display_status,
           billing_cycle, display_cycle, mrr, recurring_amount_minor, currency,
           starts_at, expires_at, renewal_date, grace_period_days, auto_renewal,
           discount_percent, branches_count, revision, updated_at, deleted_at
         )
         VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           $8, $9, $10, $11, $12,
           $13::timestamptz, $14::timestamptz, $15, $16, $17,
           $18, $19, $20, NOW(), NULL
         )
         ON CONFLICT (id) DO UPDATE SET
           library_id = EXCLUDED.library_id,
           plan_id = EXCLUDED.plan_id,
           library_name = EXCLUDED.library_name,
           plan_name = EXCLUDED.plan_name,
           status = EXCLUDED.status,
           display_status = EXCLUDED.display_status,
           billing_cycle = EXCLUDED.billing_cycle,
           display_cycle = EXCLUDED.display_cycle,
           mrr = EXCLUDED.mrr,
           recurring_amount_minor = EXCLUDED.recurring_amount_minor,
           currency = EXCLUDED.currency,
           starts_at = EXCLUDED.starts_at,
           expires_at = EXCLUDED.expires_at,
           renewal_date = EXCLUDED.renewal_date,
           grace_period_days = EXCLUDED.grace_period_days,
           auto_renewal = EXCLUDED.auto_renewal,
           discount_percent = EXCLUDED.discount_percent,
           branches_count = EXCLUDED.branches_count,
           revision = EXCLUDED.revision,
           updated_at = NOW(),
           deleted_at = NULL`,
        [
          record.id,
          record.libraryId ?? '',
          record.planId ?? '',
          record.libraryName ?? '',
          record.planName ?? '',
          record.status ?? 'TRIAL',
          record.displayStatus ?? 'Trial',
          record.billingCycle ?? 'MONTHLY',
          record.displayCycle ?? 'Monthly',
          Number(record.mrr ?? 0),
          record.recurringAmountMinor ?? null,
          record.currency ?? null,
          record.startsAt ?? null,
          record.expiresAt ?? null,
          record.renewalDate ?? null,
          record.gracePeriodDays ?? null,
          Boolean(record.autoRenewal),
          record.discountPercent ?? null,
          Number(record.branchesCount ?? 1),
          Number(record.revision ?? 0),
        ],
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
        `INSERT INTO public.superadmin_subscriptions_overview_history (
           id, subscription_id, occurred_at, actor_id, operation, previous_status, next_status, reason, revision
         )
         VALUES ($1, $2, $3::timestamptz, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          entry.id,
          entry.subscriptionId,
          entry.occurredAt,
          entry.actorId ?? '',
          entry.operation ?? '',
          entry.previousStatus ?? null,
          entry.nextStatus ?? '',
          entry.reason ?? null,
          Number(entry.revision ?? 0),
        ],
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
          `INSERT INTO public.superadmin_subscriptions_overview_records (
             id, library_id, plan_id, library_name, plan_name, status, display_status,
             billing_cycle, display_cycle, mrr, recurring_amount_minor, currency,
             starts_at, expires_at, renewal_date, grace_period_days, auto_renewal,
             discount_percent, branches_count, revision, updated_at, deleted_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6, $7,
             $8, $9, $10, $11, $12,
             $13::timestamptz, $14::timestamptz, $15, $16, $17,
             $18, $19, $20, NOW(), NULL
           )
           ON CONFLICT (id) DO UPDATE SET
             library_id = EXCLUDED.library_id,
             plan_id = EXCLUDED.plan_id,
             library_name = EXCLUDED.library_name,
             plan_name = EXCLUDED.plan_name,
             status = EXCLUDED.status,
             display_status = EXCLUDED.display_status,
             billing_cycle = EXCLUDED.billing_cycle,
             display_cycle = EXCLUDED.display_cycle,
             mrr = EXCLUDED.mrr,
             recurring_amount_minor = EXCLUDED.recurring_amount_minor,
             currency = EXCLUDED.currency,
             starts_at = EXCLUDED.starts_at,
             expires_at = EXCLUDED.expires_at,
             renewal_date = EXCLUDED.renewal_date,
             grace_period_days = EXCLUDED.grace_period_days,
             auto_renewal = EXCLUDED.auto_renewal,
             discount_percent = EXCLUDED.discount_percent,
             branches_count = EXCLUDED.branches_count,
             revision = EXCLUDED.revision,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            params.record.id,
            params.record.libraryId ?? '',
            params.record.planId ?? '',
            params.record.libraryName ?? '',
            params.record.planName ?? '',
            params.record.status ?? 'TRIAL',
            params.record.displayStatus ?? 'Trial',
            params.record.billingCycle ?? 'MONTHLY',
            params.record.displayCycle ?? 'Monthly',
            Number(params.record.mrr ?? 0),
            params.record.recurringAmountMinor ?? null,
            params.record.currency ?? null,
            params.record.startsAt ?? null,
            params.record.expiresAt ?? null,
            params.record.renewalDate ?? null,
            params.record.gracePeriodDays ?? null,
            Boolean(params.record.autoRenewal),
            params.record.discountPercent ?? null,
            Number(params.record.branchesCount ?? 1),
            Number(params.record.revision ?? 0),
          ],
        );

        await tx.query(
          `INSERT INTO public.superadmin_subscriptions_overview_history (
             id, subscription_id, occurred_at, actor_id, operation, previous_status, next_status, reason, revision
           )
           VALUES ($1, $2, $3::timestamptz, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            params.history.id,
            params.history.subscriptionId,
            params.history.occurredAt,
            params.history.actorId ?? '',
            params.history.operation ?? '',
            params.history.previousStatus ?? null,
            params.history.nextStatus ?? '',
            params.history.reason ?? null,
            Number(params.history.revision ?? 0),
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
        `SELECT ${SUBSCRIPTION_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as SubscriptionOverviewRow[];
      return rows[0] ? mapSubscriptionRow(rows[0]) : null;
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
        `SELECT ${HISTORY_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_history WHERE deleted_at IS NULL AND subscription_id = $1 ORDER BY occurred_at DESC LIMIT $2`,
        [subscriptionId, limit],
      )) as SubscriptionHistoryRow[];
      return rows.map((r) => mapHistoryRow(r));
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

  /**
   * Validates an active SaaS promo code from public.superadmin_saas_promotions against expiry and usage quota.
   */
  async validatePromotionAsync(
    rawCode: string,
    basePriceMajor = 0,
  ): Promise<SuperadminSubscriptionPromotionQuote> {
    const cleanCode = rawCode.trim();
    if (!cleanCode) {
      throw new SuperadminSubscriptionsOverviewValidationException('Promo code is required');
    }
    const ds = this.assertReadableSource();
    const rows = (await ds.query(
      `SELECT p.id::text AS id,
              p.code,
              p.description,
              p.active,
              p.discount_kind,
              p.discount_amount_minor::text AS discount_amount_minor,
              p.currency,
              p.discount_percent::text AS discount_percent,
              p.expires_at::text AS expires_at,
              p.max_uses,
              (p.expires_at IS NOT NULL AND p.expires_at < NOW()) AS is_expired,
              (SELECT COUNT(*)::int FROM public.superadmin_plans_promotion_redemptions r WHERE r.promotion_id = p.id) AS redemption_count
         FROM public.superadmin_saas_promotions p
        WHERE UPPER(BTRIM(p.code)) = UPPER(BTRIM($1))
          AND p.deleted_at IS NULL
        LIMIT 1`,
      [cleanCode],
    )) as Array<{
      id: string;
      code: string;
      description: string | null;
      active: boolean;
      discount_kind: string;
      discount_amount_minor: string | null;
      currency: string | null;
      discount_percent: string | null;
      expires_at: string | null;
      max_uses: number | null;
      is_expired: boolean;
      redemption_count: number;
    }>;

    const promo = rows[0];
    if (!promo) {
      throw new SuperadminSubscriptionsOverviewNotFoundException(cleanCode.toUpperCase());
    }
    if (!promo.active) {
      throw new SuperadminSubscriptionsOverviewValidationException(`Promo code "${promo.code}" is inactive`);
    }
    if (promo.is_expired) {
      throw new SuperadminSubscriptionsOverviewValidationException(`Promo code "${promo.code}" has expired`);
    }
    if (promo.max_uses !== null && Number(promo.redemption_count) >= Number(promo.max_uses)) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        `Promo code "${promo.code}" has reached its maximum usage limit`,
      );
    }

    const base = Math.max(0, Number(basePriceMajor) || 0);
    const kind = promo.discount_kind === 'FIXED' ? 'FIXED' : 'PERCENT';
    const discountPercentRaw = promo.discount_percent !== null ? Number(promo.discount_percent) : null;
    const rawDiscountRupees =
      kind === 'FIXED'
        ? Math.max(0, Math.round(Number(promo.discount_amount_minor ?? '0') / 100))
        : Math.round(((base * (discountPercentRaw ?? 0)) / 100) * 100) / 100;
    const computedDiscountRupees = base > 0 ? Math.min(base, rawDiscountRupees) : rawDiscountRupees;
    const finalAmountRupees = Math.round(Math.max(0, base - computedDiscountRupees) * 100) / 100;
    const effectiveDiscountPercent =
      kind === 'PERCENT' && discountPercentRaw !== null
        ? Math.round(discountPercentRaw * 100) / 100
        : base > 0
          ? Math.round(((computedDiscountRupees / base) * 100) * 100) / 100
          : 0;

    return {
      promotionId: promo.id,
      code: promo.code,
      description: promo.description,
      discountKind: kind,
      discountAmountMinor: promo.discount_amount_minor,
      discountPercent: discountPercentRaw,
      computedDiscountRupees,
      effectiveDiscountPercent,
      finalAmountRupees,
      currency: promo.currency?.trim() || 'INR',
      expiresAt: promo.expires_at,
    };
  }
}
