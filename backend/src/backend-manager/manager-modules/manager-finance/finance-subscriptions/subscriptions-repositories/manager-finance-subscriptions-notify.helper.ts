// RESPONSIBILITY: Persistent SMS/Email notification queue helper for manager finance subscriptions.
// FLOW: ManagerFinanceSubscriptionsService -> helper -> PostgreSQL (admin_notifications, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import {
  MANAGER_SUBSCRIPTIONS_EVENTS,
  MANAGER_SUBSCRIPTIONS_LIMITS,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import { recordSubscriptionAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSubscriptionActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

export interface SubscriptionBulkNotifyResult {
  readonly channel: 'SMS' | 'EMAIL';
  readonly queuedCount: number;
  readonly skippedCount: number;
  readonly skipped: Array<{ subscriptionId: string; name: string; reason: string }>;
  readonly deliveryMode: 'queued_outbox' | 'provider_configured_queued';
  readonly notificationIds: string[];
}

export async function dispatchSubscriptionsBulkNotifyTx(
  manager: EntityManager,
  libraryId: string,
  input: {
    readonly channel: 'SMS' | 'EMAIL';
    readonly subscriptionIds: readonly string[];
    readonly subject?: string;
    readonly message?: string;
  },
  actor: ManagerSubscriptionActorContext,
): Promise<SubscriptionBulkNotifyResult> {
  const uniqueIds = Array.from(new Set(input.subscriptionIds));
  const params: unknown[] = [libraryId, uniqueIds];
  const branchClause = actor.actorBranchId ? ' AND sub.branch_id = $3::uuid' : '';
  if (actor.actorBranchId) params.push(actor.actorBranchId);

  const rows = (await manager.query(
    `SELECT sub.id AS subscription_id, sub.branch_id, sub.member_id, sub.end_date::text,
            m.name, m.phone, m.email
       FROM public.manager_member_subscriptions sub
       JOIN public.admin_members m
         ON m.id = sub.member_id AND m.library_id = sub.library_id
        AND m.branch_id = sub.branch_id AND m.deleted_at IS NULL
      WHERE sub.library_id = $1::uuid AND sub.id = ANY($2::uuid[]) AND sub.deleted_at IS NULL${branchClause}`,
    params,
  )) as Array<{ subscription_id: string; branch_id: string; member_id: string; end_date: string | null; name: string; phone: string | null; email: string | null }>;

  const providerReady = input.channel === 'EMAIL' ? Boolean(process.env.SMTP_HOST?.trim()) : Boolean(process.env.SMS_GATEWAY_URL?.trim());
  const deliveryMode: SubscriptionBulkNotifyResult['deliveryMode'] = providerReady ? 'provider_configured_queued' : 'queued_outbox';
  const skipped: Array<{ subscriptionId: string; name: string; reason: string }> = [];
  const notificationIds: string[] = [];
  const foundIds = new Set(rows.map((r) => r.subscription_id));
  for (const requestedId of uniqueIds) {
    if (!foundIds.has(requestedId)) {
      skipped.push({ subscriptionId: requestedId, name: '—', reason: 'Subscription not found or belongs to another branch' });
    }
  }

  for (const r of rows) {
    const cleanPhone = (r.phone ?? '').replace(/\D/g, '');
    const cleanEmail = (r.email ?? '').trim().toLowerCase();
    if (input.channel === 'SMS' && cleanPhone.length < 10) {
      skipped.push({ subscriptionId: r.subscription_id, name: r.name, reason: 'Missing valid phone number' });
      continue;
    }
    if (input.channel === 'EMAIL' && (!cleanEmail.includes('@') || cleanEmail.endsWith('@member.local'))) {
      skipped.push({ subscriptionId: r.subscription_id, name: r.name, reason: 'Missing real email address' });
      continue;
    }
    const notifId = randomUUID();
    const title = (input.subject?.trim() || `${input.channel} Subscription Notice: ${r.name}`).slice(0, MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_TITLE_MAX);
    const body = input.message?.trim() || `Subscription notice queued via ${input.channel} (valid through: ${r.end_date ?? 'N/A'})`;
    await manager.query(
      `INSERT INTO public.admin_notifications (id, library_id, branch_id, title, message, category, priority, is_read)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, 'MEDIUM'::public.admin_notifications_priority_enum, false)`,
      [notifId, libraryId, r.branch_id, title, body.slice(0, MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_BODY_MAX), `SUBSCRIPTION_${input.channel}`],
    );
    await manager.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(),
        randomUUID(),
        MANAGER_SUBSCRIPTIONS_EVENTS.NOTIFICATION_CREATED,
        notifId,
        JSON.stringify({
          libraryId,
          branchId: r.branch_id,
          memberId: r.member_id,
          subscriptionId: r.subscription_id,
          channel: input.channel,
          channels: [input.channel],
          title,
          body: body.slice(0, MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_BODY_MAX),
          message: body.slice(0, MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_BODY_MAX),
          ...(input.channel === 'SMS' && cleanPhone.length >= 10 ? { recipientPhone: r.phone?.trim() } : {}),
          ...(input.channel === 'EMAIL' && cleanEmail.includes('@') ? { recipientEmail: cleanEmail } : {}),
        }),
      ],
    );
    notificationIds.push(notifId);
  }

  await recordSubscriptionAuditAndOutbox(manager, {
    actor, libraryId, resourceId: rows[0]?.subscription_id ?? libraryId,
    operation: 'FINANCE_SUBSCRIPTION_BULK_NOTIFY',
    detail: `Bulk ${input.channel} subscription notice: ${notificationIds.length} queued, ${skipped.length} skipped`,
    oldValue: {}, newValue: { channel: input.channel, queuedCount: notificationIds.length, skippedCount: skipped.length, deliveryMode },
    outboxEvents: [],
  });

  return { channel: input.channel, queuedCount: notificationIds.length, skippedCount: skipped.length, skipped, deliveryMode, notificationIds };
}
