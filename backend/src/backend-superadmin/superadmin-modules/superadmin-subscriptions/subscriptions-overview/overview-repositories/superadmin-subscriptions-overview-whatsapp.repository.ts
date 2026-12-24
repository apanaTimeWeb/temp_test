// RESPONSIBILITY: Fail-closed PostgreSQL repository for bulk WhatsApp metadata batch persistence in subscriptions-overview (audit_logs + outbox_events).
// FLOW: BulkWhatsappDispatchService -> SuperadminSubscriptionsOverviewWhatsappRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-events.constants.js';
import { SuperadminSubscriptionsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import {
  UUID_REGEX,
  mapOverviewPgError,
  mapSubscriptionRow,
  normalizeAuditMeta,
  resolveAuditableActorId,
  type SubscriptionOverviewRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';
import {
  CANONICAL_SUBSCRIPTION_FROM_SQL,
  CANONICAL_SUBSCRIPTION_SELECT_COLUMNS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.sql.js';
import type {
  OverviewWhatsappDispatchStoragePort,
  SuperadminActorContext,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@Injectable()
export class SuperadminSubscriptionsOverviewWhatsappRepository
  implements OverviewWhatsappDispatchStoragePort
{
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSubscriptionsOverviewInternalException(
      'SUBSCRIPTIONS.OVERVIEW.DATASOURCE_UNAVAILABLE',
    );
  }

  async findByIdsAsync(
    ids: readonly string[],
  ): Promise<readonly SuperadminSubscriptionViewRecord[]> {
    const validIds = ids.filter((id) => UUID_REGEX.test(id));
    if (validIds.length === 0) return [];
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${CANONICAL_SUBSCRIPTION_SELECT_COLUMNS}
         FROM ${CANONICAL_SUBSCRIPTION_FROM_SQL}
         WHERE s.deleted_at IS NULL AND s.id = ANY($1::uuid[])
         ORDER BY s.updated_at DESC, s.id DESC`,
        [validIds],
      )) as SubscriptionOverviewRow[];
      return rows.map((row) => mapSubscriptionRow(row));
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.QUERY_FAILED');
    }
  }

  async recordWhatsappBatchAsync(payload: {
    subscriberIds: readonly string[];
    templateKey: string;
    message: string;
    includeOverdueOnly: boolean;
    actor: SuperadminActorContext;
  }): Promise<{ readonly batchId: string; readonly dispatchedCount: number }> {
    const ds = this.assertReadableSource();
    const batchId = randomUUID();
    const meta = normalizeAuditMeta({
      roleId: payload.actor.roleId,
      requestId: payload.actor.requestId,
      ipAddress: payload.actor.ipAddress,
    });

    try {
      await ds.transaction(async (tx) => {
        const auditableActorId = await resolveAuditableActorId(tx, payload.actor.actorId);
        const summaryJson = JSON.stringify({
          batchId,
          templateKey: payload.templateKey,
          subscriberIds: payload.subscriberIds,
          recipientCount: payload.subscriberIds.length,
          includeOverdueOnly: payload.includeOverdueOnly,
          deliveryMode: 'METADATA_BATCH_MANUAL_WA_LINK',
        });

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, 'BULK_WHATSAPP_DISPATCH', CURRENT_TIMESTAMP, 'SUCCESS',
             'SUBSCRIPTION_WHATSAPP_BATCH', $4::text, $5::uuid, $6::jsonb, $7::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            meta.actorRole,
            batchId,
            meta.requestId,
            summaryJson,
            meta.ipAddress,
          ],
        );

        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_WHATSAPP_DISPATCHED,
            batchId,
            summaryJson,
          ],
        );
      });

      return { batchId, dispatchedCount: payload.subscriberIds.length };
    } catch (err) {
      mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.WHATSAPP_DISPATCH_PERSIST_FAILED');
    }
  }
}
