// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-overview on canonical public.superadmin_saas_subscriptions (Rule 39A, <= 200L).
// FLOW: Services -> SearchRepository -> search.sql / helpers / catalog -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { getCycleMonths, majorToMinorBigInt, minorToMajor } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import { SuperadminSubscriptionsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { assertPlanDowngradeQuotasAsync } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-quota-check.helper.js';
import { createInitialInvoiceForSubscriptionTx } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-auto-invoice.helper.js';
import {
  lockAndQuotePromotionInTx,
  queryLibrariesCatalogAsync,
  queryPlansCatalogAsync,
  queryValidatePromotionAsync,
  recordPromotionRedemptionInTx,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-catalog.repository.js';
import {
  HISTORY_SELECT_COLUMNS,
  UUID_REGEX,
  buildOverviewFilterClause,
  mapHistoryRow,
  mapOverviewPgError,
  mapSubscriptionRow,
  normalizeAuditMeta,
  resolveAuditableActorId,
  type SubscriptionHistoryRow,
  type SubscriptionOverviewRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';
import {
  CANONICAL_SUBSCRIPTION_FROM_SQL,
  CANONICAL_SUBSCRIPTION_SELECT_COLUMNS,
  persistCanonicalSubscription,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.sql.js';
import type {
  OverviewMutationCommitParams,
  OverviewQueryStoragePort,
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionPromotionQuote,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

const INSERT_HISTORY_SQL = `INSERT INTO public.superadmin_subscriptions_overview_history (
  id, subscription_id, occurred_at, actor_id, operation, previous_status, next_status, reason, revision
) VALUES ($1,$2,$3::timestamptz,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`;

@Injectable()
export class SuperadminSubscriptionsOverviewSearchRepository implements OverviewQueryStoragePort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSubscriptionsOverviewInternalException('SUBSCRIPTIONS.OVERVIEW.DATASOURCE_UNAVAILABLE');
  }
  async save(record: SuperadminSubscriptionViewRecord): Promise<void> {
    try { await persistCanonicalSubscription(this.assertReadableSource(), record, UUID_REGEX); } catch (err) { mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.PERSIST_FAILED'); }
  }
  async appendHistory(entry: SuperadminSubscriptionHistoryEntry): Promise<void> {
    try {
      await this.assertReadableSource().query(INSERT_HISTORY_SQL, [
        entry.id, entry.subscriptionId, entry.occurredAt, entry.actorId ?? '',
        entry.operation ?? '', entry.previousStatus ?? null, entry.nextStatus ?? '', entry.reason ?? null, Number(entry.revision ?? 0),
      ]);
    } catch (err) { mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.HISTORY_PERSIST_FAILED'); }
  }

  async commitMutationWithHistoryAsync(params: OverviewMutationCommitParams): Promise<void> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        let lockedPromo: SuperadminSubscriptionPromotionQuote | null = null;
        let recordToPersist = params.record;
        let historyReason = params.history.reason ?? null;
        if (params.couponCode?.trim() && params.record.revision === 0 && params.record.status !== 'TRIAL') {
          const mult = getCycleMonths(params.record.billingCycle);
          const expectedCurrency = (params.record.currency ?? 'INR').trim().toUpperCase() || 'INR';
          lockedPromo = await lockAndQuotePromotionInTx(
            tx,
            params.couponCode,
            params.basePriceMajor ?? minorToMajor(majorToMinorBigInt(params.record.mrr) * BigInt(mult)),
            params.record.planId || undefined,
            expectedCurrency,
          );
          const cycleNetMinor = majorToMinorBigInt(lockedPromo.finalAmountRupees);
          const multBig = BigInt(mult);
          recordToPersist = Object.freeze({
            ...params.record,
            mrr: minorToMajor((cycleNetMinor + multBig / 2n) / multBig),
            recurringAmountMinor: cycleNetMinor.toString(),
            discountPercent: lockedPromo.effectiveDiscountPercent > 0 ? lockedPromo.effectiveDiscountPercent : null,
          });
          historyReason = `Coupon applied: ${lockedPromo.code} (-${lockedPromo.effectiveDiscountPercent}%)`;
        }
        await persistCanonicalSubscription(tx, recordToPersist, UUID_REGEX, params.expectedRevision);
        const autoInvoiceNumber = params.record.revision === 0 && params.record.status === 'ACTIVE'
          ? await createInitialInvoiceForSubscriptionTx(tx, recordToPersist)
          : null;
        if (lockedPromo) {
          await recordPromotionRedemptionInTx(tx, {
            promotionId: lockedPromo.promotionId,
            libraryId: recordToPersist.libraryId,
            subscriptionId: recordToPersist.id,
            idempotencyKey: params.idempotencyKey,
          });
        }
        await tx.query(INSERT_HISTORY_SQL, [
          params.history.id, params.history.subscriptionId, params.history.occurredAt, params.history.actorId ?? '',
          params.history.operation ?? '', params.history.previousStatus ?? null, params.history.nextStatus ?? '', historyReason, Number(params.history.revision ?? 0),
        ]);
        const auditableActorId = await resolveAuditableActorId(tx, params.actor.actorId);
        const meta = normalizeAuditMeta({ roleId: params.actor.roleId, requestId: params.actor.requestId, ipAddress: params.actor.ipAddress });
        await tx.query(
          `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address)
           VALUES ($1::uuid,$2::uuid,$3,$4,CURRENT_TIMESTAMP,'SUCCESS','SUBSCRIPTION_OVERVIEW',$5::text,$6::uuid,$7::jsonb,$8::inet)`,
          [randomUUID(), auditableActorId, meta.actorRole, params.operation, params.record.id, meta.requestId, JSON.stringify({ ...params.auditPayload, ...(autoInvoiceNumber ? { autoInvoiceNumber } : {}) }), meta.ipAddress],
        );
        const outboxAggregateId = UUID_REGEX.test(params.record.id) ? params.record.id : auditableActorId ?? randomUUID();
        await tx.query(
          `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
           VALUES ($1::uuid,$2::uuid,$3::text,$4::uuid,$5::jsonb,1,CURRENT_TIMESTAMP,0,'PENDING')`,
          [randomUUID(), randomUUID(), params.eventType, outboxAggregateId, JSON.stringify({ resourceId: params.record.id, actorId: params.actor.actorId, ...params.auditPayload })],
        );
      });
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.PERSIST_FAILED');
    }
  }

  async allAsync(): Promise<readonly SuperadminSubscriptionViewRecord[]> {
    try {
      const rows = (await this.assertReadableSource().query(
        `SELECT ${CANONICAL_SUBSCRIPTION_SELECT_COLUMNS} FROM ${CANONICAL_SUBSCRIPTION_FROM_SQL} WHERE s.deleted_at IS NULL ORDER BY s.updated_at DESC, s.id DESC`,
      )) as SubscriptionOverviewRow[];
      return rows.map((r) => mapSubscriptionRow(r));
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.QUERY_FAILED');
    }
  }

  async list(filters: { search?: string; status?: string; cycle?: string; plan?: string; page: number; limit: number }) {
    const ds = this.assertReadableSource();
    const { whereSql, params } = buildOverviewFilterClause(filters);
    const offset = (filters.page - 1) * filters.limit;
    try {
      const [itemRows, countRows, summaryRows] = (await Promise.all([
        ds.query(`SELECT ${CANONICAL_SUBSCRIPTION_SELECT_COLUMNS} FROM ${CANONICAL_SUBSCRIPTION_FROM_SQL} WHERE ${whereSql} ORDER BY s.updated_at DESC, s.id DESC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`, [...params, filters.limit, offset]),
        ds.query(`SELECT COUNT(*)::int AS total FROM ${CANONICAL_SUBSCRIPTION_FROM_SQL} WHERE ${whereSql}`, params),
        ds.query(`SELECT ${CANONICAL_SUBSCRIPTION_SELECT_COLUMNS} FROM ${CANONICAL_SUBSCRIPTION_FROM_SQL} WHERE s.deleted_at IS NULL ORDER BY s.updated_at DESC, s.id DESC`),
      ])) as [SubscriptionOverviewRow[], Array<{ total?: number | string }>, SubscriptionOverviewRow[]];
      return {
        items: itemRows.map((r) => mapSubscriptionRow(r)),
        allSummaryItems: summaryRows.map((r) => mapSubscriptionRow(r)),
        total: Number(countRows[0]?.total ?? 0),
        page: filters.page,
        limit: filters.limit,
      };
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.QUERY_FAILED');
    }
  }

  async findById(id: string): Promise<SuperadminSubscriptionViewRecord | null> {
    if (!UUID_REGEX.test(id.trim())) return null;
    try {
      const rows = (await this.assertReadableSource().query(
        `SELECT ${CANONICAL_SUBSCRIPTION_SELECT_COLUMNS} FROM ${CANONICAL_SUBSCRIPTION_FROM_SQL} WHERE s.deleted_at IS NULL AND s.id = $1::uuid LIMIT 1`,
        [id.trim()],
      )) as SubscriptionOverviewRow[];
      return rows[0] ? mapSubscriptionRow(rows[0]) : null;
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.QUERY_FAILED');
    }
  }

  async listHistory(subscriptionId: string, limit: number): Promise<readonly SuperadminSubscriptionHistoryEntry[]> {
    try {
      const rows = (await this.assertReadableSource().query(
        `SELECT ${HISTORY_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_history WHERE deleted_at IS NULL AND subscription_id = $1 ORDER BY occurred_at DESC, id DESC LIMIT $2::int`,
        [subscriptionId, limit],
      )) as SubscriptionHistoryRow[];
      return rows.map((r) => mapHistoryRow(r));
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.HISTORY_QUERY_FAILED');
    }
  }

  listPlansCatalogAsync(): Promise<readonly Record<string, unknown>[]> {
    return queryPlansCatalogAsync(this.assertReadableSource());
  }

  listLibrariesCatalogAsync(): Promise<readonly Record<string, unknown>[]> {
    return queryLibrariesCatalogAsync(this.assertReadableSource());
  }

  validatePromotionAsync(rawCode: string, basePriceMajor = 0, planId?: string, expectedCurrency = 'INR'): Promise<SuperadminSubscriptionPromotionQuote> {
    return queryValidatePromotionAsync(this.assertReadableSource(), rawCode, basePriceMajor, planId, expectedCurrency);
  }
  checkPlanDowngradeQuotasAsync(params: { libraryId: string; planId?: string; planName: string }): Promise<void> {
    return assertPlanDowngradeQuotasAsync(this.assertReadableSource(), params);
  }
}
