// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-overview (search/CRUD/audit/outbox).
// FLOW: Services -> SearchRepository -> helpers / catalog -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import {
  SuperadminSubscriptionsOverviewConflictException,
  SuperadminSubscriptionsOverviewInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import {
  queryLibrariesCatalogAsync,
  queryPlansCatalogAsync,
  queryValidatePromotionAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-catalog.repository.js';
import {
  HISTORY_SELECT_COLUMNS,
  SUBSCRIPTION_SELECT_COLUMNS,
  UUID_REGEX,
  buildOverviewFilterClause,
  buildRecordParams,
  mapHistoryRow,
  mapOverviewPgError,
  mapSubscriptionRow,
  normalizeAuditMeta,
  resolveAuditableActorId,
  type SubscriptionHistoryRow,
  type SubscriptionOverviewRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';
import type {
  OverviewMutationCommitParams,
  OverviewQueryStoragePort,
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionPromotionQuote,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

const INSERT_RECORD_SQL = `INSERT INTO public.superadmin_subscriptions_overview_records (
  id, library_id, plan_id, library_name, plan_name, status, display_status,
  billing_cycle, display_cycle, mrr, recurring_amount_minor, currency,
  starts_at, expires_at, renewal_date, grace_period_days, auto_renewal,
  discount_percent, branches_count, revision, updated_at, deleted_at
) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::timestamptz,$14::timestamptz,$15,$16,$17,$18,$19,$20,NOW(),NULL)
ON CONFLICT (id) DO NOTHING RETURNING id`;

const UPDATE_RECORD_SQL = `UPDATE public.superadmin_subscriptions_overview_records SET
  library_id=$2, plan_id=$3, library_name=$4, plan_name=$5, status=$6, display_status=$7,
  billing_cycle=$8, display_cycle=$9, mrr=$10, recurring_amount_minor=$11, currency=$12,
  starts_at=$13::timestamptz, expires_at=$14::timestamptz, renewal_date=$15, grace_period_days=$16,
  auto_renewal=$17, discount_percent=$18, branches_count=$19, revision=$20, updated_at=NOW()
WHERE id=$1 AND deleted_at IS NULL AND revision=$21 RETURNING id`;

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

  private async persistRecord(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    record: SuperadminSubscriptionViewRecord,
    expectedRevision?: number,
  ): Promise<void> {
    const isCreate = record.revision === 0 && expectedRevision === undefined;
    const rows = (isCreate
      ? await tx.query(INSERT_RECORD_SQL, buildRecordParams(record))
      : await tx.query(UPDATE_RECORD_SQL, [...buildRecordParams(record), expectedRevision ?? Math.max(0, record.revision - 1)])) as Array<{ id?: string }>;
    if (rows.length === 0) {
      throw new SuperadminSubscriptionsOverviewConflictException(
        isCreate ? 'SUBSCRIPTIONS.OVERVIEW.RECORD_EXISTS' : 'SUBSCRIPTIONS.OVERVIEW.REVISION_OR_DELETED_CONFLICT',
      );
    }
  }

  async save(record: SuperadminSubscriptionViewRecord): Promise<void> {
    try {
      await this.persistRecord(this.assertReadableSource(), record);
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.PERSIST_FAILED');
    }
  }

  async appendHistory(entry: SuperadminSubscriptionHistoryEntry): Promise<void> {
    try {
      await this.assertReadableSource().query(INSERT_HISTORY_SQL, [
        entry.id, entry.subscriptionId, entry.occurredAt, entry.actorId ?? '',
        entry.operation ?? '', entry.previousStatus ?? null, entry.nextStatus ?? '', entry.reason ?? null, Number(entry.revision ?? 0),
      ]);
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.HISTORY_PERSIST_FAILED');
    }
  }

  async commitMutationWithHistoryAsync(params: OverviewMutationCommitParams): Promise<void> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await this.persistRecord(tx, params.record, params.expectedRevision);
        await tx.query(INSERT_HISTORY_SQL, [
          params.history.id, params.history.subscriptionId, params.history.occurredAt, params.history.actorId ?? '',
          params.history.operation ?? '', params.history.previousStatus ?? null, params.history.nextStatus ?? '', params.history.reason ?? null, Number(params.history.revision ?? 0),
        ]);
        const auditableActorId = await resolveAuditableActorId(tx, params.actor.actorId);
        const meta = normalizeAuditMeta({ roleId: params.actor.roleId, requestId: params.actor.requestId, ipAddress: params.actor.ipAddress });
        await tx.query(
          `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address)
           VALUES ($1::uuid,$2::uuid,$3,$4,CURRENT_TIMESTAMP,'SUCCESS','SUBSCRIPTION_OVERVIEW',$5::text,$6::uuid,$7::jsonb,$8::inet)`,
          [randomUUID(), auditableActorId, meta.actorRole, params.operation, params.record.id, meta.requestId, JSON.stringify(params.auditPayload), meta.ipAddress],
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
        `SELECT ${SUBSCRIPTION_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC`,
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
        ds.query(`SELECT ${SUBSCRIPTION_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records WHERE ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`, [...params, filters.limit, offset]),
        ds.query(`SELECT COUNT(*)::int AS total FROM public.superadmin_subscriptions_overview_records WHERE ${whereSql}`, params),
        ds.query(`SELECT ${SUBSCRIPTION_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC`),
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
    try {
      const rows = (await this.assertReadableSource().query(
        `SELECT ${SUBSCRIPTION_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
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

  validatePromotionAsync(rawCode: string, basePriceMajor = 0): Promise<SuperadminSubscriptionPromotionQuote> {
    return queryValidatePromotionAsync(this.assertReadableSource(), rawCode, basePriceMajor);
  }
}
