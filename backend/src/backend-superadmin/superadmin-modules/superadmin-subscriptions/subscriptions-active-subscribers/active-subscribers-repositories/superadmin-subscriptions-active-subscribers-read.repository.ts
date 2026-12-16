// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for subscriptions-active-subscribers; executes parameterized reads and transactional audit/outbox WhatsApp dispatch logging.
// FLOW: Services -> SuperadminSubscriptionsActiveSubscribersReadRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminActiveSubscribersInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import type {
  ActiveSubscriberCycle,
  ActiveSubscriberPaymentStatus,
  ActiveSubscribersAuditMeta,
  ActiveSubscribersReadStoragePort,
  ActiveSubscribersWhatsAppDispatchPort,
  SuperadminActiveSubscriberRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(meta?: ActiveSubscribersAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta?.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta?.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta?.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

interface SubscriptionOverviewSubscriberRow {
  readonly id?: string;
  readonly library_name?: string | null;
  readonly plan_name?: string | null;
  readonly status?: string | null;
  readonly billing_cycle?: string | null;
  readonly mrr?: string | number | null;
  readonly renewal_date?: string | null;
  readonly email?: string | null;
  readonly phone?: string | null;
  readonly billing_contact?: string | null;
}

const SUBSCRIBER_SELECT_COLUMNS =
  'id, library_name, plan_name, status, billing_cycle, mrr, renewal_date, email, phone, billing_contact';

function mapRowToSubscriber(row: SubscriptionOverviewSubscriberRow): SuperadminActiveSubscriberRecord {
  const rawStatus = String(row.status ?? 'Active').toUpperCase();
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
  const cycleRaw = String(row.billing_cycle ?? 'Monthly').toUpperCase();
  const cycle: ActiveSubscriberCycle = cycleRaw === 'YEARLY' || cycleRaw === 'ANNUAL' ? 'Yearly' : 'Monthly';

  return {
    id: String(row.id ?? ''),
    tenant: String(row.library_name && row.library_name.trim() ? row.library_name : 'Library Account'),
    email: typeof row.email === 'string' && row.email.trim() ? row.email : undefined,
    phone: typeof row.phone === 'string' && row.phone.trim() ? row.phone : undefined,
    billingContact:
      typeof row.billing_contact === 'string' && row.billing_contact.trim() ? row.billing_contact : undefined,
    renewalDate: typeof row.renewal_date === 'string' && row.renewal_date.trim() ? row.renewal_date : undefined,
    plan: String(row.plan_name && row.plan_name.trim() ? row.plan_name : 'Starter'),
    cycle,
    status: statusMap[rawStatus] ?? 'Paid',
    mrr: Number(row.mrr ?? 0),
  };
}

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersReadRepository
  implements ActiveSubscribersReadStoragePort, ActiveSubscribersWhatsAppDispatchPort
{
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminActiveSubscribersInternalException(
      'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.DATASOURCE_UNAVAILABLE',
    );
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId?: string,
  ): Promise<string | null> {
    if (!actorId || !UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  async findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminActiveSubscriberRecord[]> {
    if (ids.length === 0) return [];
    const ds = this.assertReadableSource();
    try {
      const dbRows = (await ds.query(
        `SELECT ${SUBSCRIBER_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records
         WHERE deleted_at IS NULL AND id = ANY($1::text[])`,
        [ids],
      )) as SubscriptionOverviewSubscriberRow[];
      return dbRows.filter((row) => Boolean(row.id)).map((row) => mapRowToSubscriber(row));
    } catch (err) {
      if (err instanceof SuperadminActiveSubscribersInternalException) throw err;
      throw new SuperadminActiveSubscribersInternalException(
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED',
      );
    }
  }

  async findOverdueWithPhoneAsync(): Promise<readonly SuperadminActiveSubscriberRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const dbRows = (await ds.query(
        `SELECT ${SUBSCRIBER_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records
         WHERE deleted_at IS NULL
         ORDER BY updated_at DESC, id DESC`,
      )) as SubscriptionOverviewSubscriberRow[];
      return dbRows
        .filter((row) => Boolean(row.id))
        .map((row) => mapRowToSubscriber(row))
        .filter((r) => r.status === 'Overdue' && typeof r.phone === 'string' && r.phone.trim().length > 0);
    } catch (err) {
      if (err instanceof SuperadminActiveSubscribersInternalException) throw err;
      throw new SuperadminActiveSubscribersInternalException(
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED',
      );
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
    const search = filters.search?.trim().toLowerCase() ?? '';
    const status = filters.status?.trim() ?? '';
    const plan = filters.plan?.trim().toLowerCase() ?? '';
    const cycle = filters.cycle?.trim() ?? '';

    let allRecords: readonly SuperadminActiveSubscriberRecord[];
    try {
      const dbRows = (await ds.query(
        `SELECT ${SUBSCRIBER_SELECT_COLUMNS} FROM public.superadmin_subscriptions_overview_records
         WHERE deleted_at IS NULL
         ORDER BY updated_at DESC, id DESC`,
      )) as SubscriptionOverviewSubscriberRow[];
      allRecords = dbRows.filter((row) => Boolean(row.id)).map((row) => mapRowToSubscriber(row));
    } catch (err) {
      if (err instanceof SuperadminActiveSubscribersInternalException) throw err;
      throw new SuperadminActiveSubscribersInternalException(
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED',
      );
    }

    const filtered = allRecords.filter((item) => {
      if (search) {
        const hay =
          `${item.id} ${item.tenant} ${item.plan} ${item.email ?? ''} ${item.billingContact ?? ''} ${item.phone ?? ''}`.toLowerCase();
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
      allSummaryItems: allRecords,
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }

  /**
   * @description Atomically records bulk WhatsApp dispatch metadata in audit_logs and outbox_events.
   */
  async sendBulk(payload: {
    subscriberIds: readonly string[];
    templateKey: string;
    message: string;
    requestId: string;
    auditMeta?: ActiveSubscribersAuditMeta;
  }): Promise<{
    dispatchedCount: number;
    skippedCount: number;
    batchId: string;
  }> {
    const ds = this.assertReadableSource();
    const batchId = randomUUID();
    const auditMeta = normalizeAuditMeta({
      actorId: payload.auditMeta?.actorId ?? 'system',
      roleId: payload.auditMeta?.roleId,
      requestId: payload.requestId,
      ipAddress: payload.auditMeta?.ipAddress,
    });

    try {
      await ds.transaction(async (tx) => {
        const auditableActorId = await this.resolveAuditableActorId(tx, payload.auditMeta?.actorId);
        const eventSummary = {
          batchId,
          templateKey: payload.templateKey,
          subscriberIds: payload.subscriberIds,
          recipientCount: payload.subscriberIds.length,
        };

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, 'BULK_WHATSAPP_DISPATCH', CURRENT_TIMESTAMP, 'SUCCESS',
             'SUBSCRIBER_WHATSAPP_BATCH', $4, $5::uuid, $6::jsonb, $7::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            auditMeta.actorRole,
            batchId,
            auditMeta.requestId,
            JSON.stringify(eventSummary),
            auditMeta.ipAddress,
          ],
        );

        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, 'superadmin.subscriptions.active_subscribers.whatsapp_dispatch',
             $3::uuid, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [randomUUID(), randomUUID(), batchId, JSON.stringify(eventSummary)],
        );
      });

      return {
        dispatchedCount: payload.subscriberIds.length,
        skippedCount: 0,
        batchId,
      };
    } catch (err) {
      if (err instanceof SuperadminActiveSubscribersInternalException) throw err;
      throw new SuperadminActiveSubscribersInternalException(
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.DISPATCH_PERSIST_FAILED',
      );
    }
  }
}
