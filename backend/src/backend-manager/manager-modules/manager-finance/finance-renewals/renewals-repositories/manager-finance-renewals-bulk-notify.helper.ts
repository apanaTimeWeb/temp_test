// RESPONSIBILITY: Persistent SMS/Email bulk renewal notification queue helper backed by admin_notifications and outbox_events.
// FLOW: ManagerFinanceRenewalsService -> dispatchRenewalsBulkNotifyTx -> PostgreSQL (admin_members, admin_notifications, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import {
  MANAGER_RENEWALS_EVENTS,
  MANAGER_RENEWALS_LIMITS,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

export interface RenewalBulkNotifyResult {
  readonly channel: 'SMS' | 'EMAIL';
  readonly queuedCount: number;
  readonly skippedCount: number;
  readonly skipped: Array<{ memberId: string; name: string; reason: string }>;
  readonly deliveryMode: 'queued_outbox' | 'provider_configured_queued';
  readonly notificationIds: string[];
}

export async function dispatchRenewalsBulkNotifyTx(
  manager: EntityManager,
  libraryId: string,
  input: { readonly channel: 'SMS' | 'EMAIL'; readonly memberIds: readonly string[]; readonly subject?: string; readonly message?: string },
  actor: ManagerRenewalsActorContext,
): Promise<RenewalBulkNotifyResult> {
  const uniqueIds = Array.from(new Set(input.memberIds));
  const params: unknown[] = [libraryId, uniqueIds];
  const branchClause = actor.actorBranchId ? ' AND m.branch_id = $3::uuid' : '';
  if (actor.actorBranchId) params.push(actor.actorBranchId);

  const members = (await manager.query(
    `SELECT m.id, m.branch_id, m.name, m.phone, m.email, m.expiry_date::text
       FROM public.admin_members m
      WHERE m.library_id = $1::uuid AND m.id = ANY($2::uuid[]) AND m.deleted_at IS NULL${branchClause}`,
    params,
  )) as Array<{ id: string; branch_id: string; name: string; phone: string | null; email: string | null; expiry_date: string | null }>;

  const providerReady = input.channel === 'EMAIL' ? Boolean(process.env.SMTP_HOST?.trim()) : Boolean(process.env.SMS_GATEWAY_URL?.trim());
  const deliveryMode: RenewalBulkNotifyResult['deliveryMode'] = providerReady ? 'provider_configured_queued' : 'queued_outbox';
  const skipped: Array<{ memberId: string; name: string; reason: string }> = [];
  const notificationIds: string[] = [];

  for (const m of members) {
    const cleanPhone = (m.phone ?? '').replace(/\D/g, '');
    const cleanEmail = (m.email ?? '').trim().toLowerCase();
    if (input.channel === 'SMS' && cleanPhone.length < 10) {
      skipped.push({ memberId: m.id, name: m.name, reason: 'Missing valid phone number' });
      continue;
    }
    if (input.channel === 'EMAIL' && (!cleanEmail.includes('@') || cleanEmail.endsWith('@member.local'))) {
      skipped.push({ memberId: m.id, name: m.name, reason: 'Missing real email address' });
      continue;
    }
    const notifId = randomUUID();
    const title = (input.subject?.trim() || `${input.channel} Renewal Alert: ${m.name}`).slice(0, MANAGER_RENEWALS_LIMITS.NOTIF_TITLE_MAX);
    const body = input.message?.trim() || `Membership renewal notice queued via ${input.channel} (expiry: ${m.expiry_date ?? 'N/A'})`;
    await manager.query(
      `INSERT INTO public.admin_notifications (id, library_id, branch_id, title, message, category, priority, is_read)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, 'HIGH'::public.admin_notifications_priority_enum, false)`,
      [notifId, libraryId, m.branch_id, title, body.slice(0, 1000), `RENEWAL_${input.channel}`],
    );
    await manager.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(),
        randomUUID(),
        MANAGER_RENEWALS_EVENTS.NOTIFICATION_CREATED,
        notifId,
        JSON.stringify({
          libraryId,
          branchId: m.branch_id,
          memberId: m.id,
          channel: input.channel,
          category: `RENEWAL_${input.channel}`,
          phone: input.channel === 'SMS' ? cleanPhone : undefined,
          email: input.channel === 'EMAIL' ? cleanEmail : undefined,
          title,
          message: body.slice(0, 1000),
        }),
      ],
    );
    notificationIds.push(notifId);
  }

  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_notifications', resourceId: notificationIds[0] ?? libraryId,
    operation: 'FINANCE_RENEWAL_BULK_NOTIFY',
    detail: `Bulk ${input.channel} renewal dispatch queued: ${notificationIds.length} queued, ${skipped.length} skipped`,
    oldValue: {}, newValue: { channel: input.channel, queuedCount: notificationIds.length, skippedCount: skipped.length, deliveryMode },
    outboxEvents: [],
  });

  return { channel: input.channel, queuedCount: notificationIds.length, skippedCount: skipped.length, skipped, deliveryMode, notificationIds };
}
