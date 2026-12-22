// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-active-subscribers; parameterized SQL reads and transactional audit/outbox WhatsApp metadata logging.
// FLOW: Services -> SuperadminSubscriptionsActiveSubscribersReadRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import {
  SUPERADMIN_ACTIVE_SUBSCRIBERS_OVERDUE_DB_STATUSES,
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminActiveSubscribersInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import {
  SUBSCRIBER_SELECT_COLUMNS,
  buildSubscriberFilterClause,
  mapActiveSubscribersPgError,
  mapRowToSubscriber,
  normalizeAuditMeta,
  resolveAuditableActorId,
  type SubscriptionOverviewSubscriberRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.helpers.js';
import type {
  ActiveSubscribersAuditMeta,
  ActiveSubscribersReadStoragePort,
  ActiveSubscribersWhatsAppDispatchPort,
  SuperadminActiveSubscriberRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersReadRepository
  implements ActiveSubscribersReadStoragePort, ActiveSubscribersWhatsAppDispatchPort
{
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminActiveSubscribersInternalException(
      'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.DATASOURCE_UNAVAILABLE',
    );
  }

  async findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminActiveSubscriberRecord[]> {
    if (ids.length === 0) return [];
    const ds = this.assertReadableSource();
    try {
      const dbRows = (await ds.query(
        `SELECT ${SUBSCRIBER_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records
         WHERE deleted_at IS NULL AND id = ANY($1::text[])
         ORDER BY updated_at DESC, id DESC`,
        [ids],
      )) as SubscriptionOverviewSubscriberRow[];
      return dbRows.filter((row) => Boolean(row.id)).map((row) => mapRowToSubscriber(row));
    } catch (err) {
      mapActiveSubscribersPgError(err, 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED');
    }
  }

  async findOverdueWithPhoneAsync(): Promise<readonly SuperadminActiveSubscriberRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const dbRows = (await ds.query(
        `SELECT ${SUBSCRIBER_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records
         WHERE deleted_at IS NULL AND phone IS NOT NULL AND BTRIM(phone) <> ''
           AND UPPER(COALESCE(status, 'ACTIVE')) = ANY($1::text[])
         ORDER BY updated_at DESC, id DESC`,
        [SUPERADMIN_ACTIVE_SUBSCRIBERS_OVERDUE_DB_STATUSES],
      )) as SubscriptionOverviewSubscriberRow[];
      return dbRows.filter((row) => Boolean(row.id)).map((row) => mapRowToSubscriber(row));
    } catch (err) {
      mapActiveSubscribersPgError(err, 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED');
    }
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
    allSummaryItems: readonly SuperadminActiveSubscriberRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const ds = this.assertReadableSource();
    const { whereSql, params } = buildSubscriberFilterClause(filters);
    const offset = (filters.page - 1) * filters.limit;
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    try {
      const [itemRows, countRows, summaryRows] = (await Promise.all([
        ds.query(
          `SELECT ${SUBSCRIBER_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records
           WHERE ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int`,
          [...params, filters.limit, offset],
        ),
        ds.query(
          `SELECT COUNT(*)::int AS total FROM public.superadmin_subscriptions_overview_records WHERE ${whereSql}`,
          params,
        ),
        ds.query(
          `SELECT ${SUBSCRIBER_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records
           WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC`,
        ),
      ])) as [SubscriptionOverviewSubscriberRow[], Array<{ total?: number | string }>, SubscriptionOverviewSubscriberRow[]];

      return {
        items: itemRows.filter((row) => Boolean(row.id)).map((row) => mapRowToSubscriber(row)),
        allSummaryItems: summaryRows.filter((row) => Boolean(row.id)).map((row) => mapRowToSubscriber(row)),
        total: Number(countRows[0]?.total ?? 0),
        page: filters.page,
        limit: filters.limit,
      };
    } catch (err) {
      mapActiveSubscribersPgError(err, 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED');
    }
  }

  /** Atomically records bulk WhatsApp dispatch metadata in audit_logs and outbox_events (no external send). */
  async sendBulk(payload: {
    subscriberIds: readonly string[];
    templateKey: string;
    message: string;
    requestId: string;
    auditMeta?: ActiveSubscribersAuditMeta;
  }): Promise<{ dispatchedCount: number; skippedCount: number; batchId: string }> {
    const ds = this.assertReadableSource();
    const batchId = randomUUID();
    const auditMeta = normalizeAuditMeta({
      actorId: payload.auditMeta?.actorId ?? '',
      roleId: payload.auditMeta?.roleId,
      requestId: payload.requestId,
      ipAddress: payload.auditMeta?.ipAddress,
    });

    try {
      await ds.transaction(async (tx) => {
        const auditableActorId = await resolveAuditableActorId(tx, payload.auditMeta?.actorId);
        const eventSummary = {
          batchId,
          templateKey: payload.templateKey,
          subscriberIds: payload.subscriberIds,
          recipientCount: payload.subscriberIds.length,
        };
        const summaryJson = JSON.stringify(eventSummary);

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, 'BULK_WHATSAPP_DISPATCH', CURRENT_TIMESTAMP, 'SUCCESS',
             'SUBSCRIBER_WHATSAPP_BATCH', $4::text, $5::uuid, $6::jsonb, $7::inet
           )`,
          [randomUUID(), auditableActorId, auditMeta.actorRole, batchId, auditMeta.requestId, summaryJson, auditMeta.ipAddress],
        );

        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [randomUUID(), randomUUID(), SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_EVENTS.WHATSAPP_DISPATCHED, batchId, summaryJson],
        );
      });

      return { dispatchedCount: payload.subscriberIds.length, skippedCount: 0, batchId };
    } catch (err) {
      mapActiveSubscribersPgError(err, 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.DISPATCH_PERSIST_FAILED');
    }
  }
}
