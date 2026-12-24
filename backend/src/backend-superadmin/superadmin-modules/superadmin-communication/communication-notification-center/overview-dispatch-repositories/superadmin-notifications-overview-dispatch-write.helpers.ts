// RESPONSIBILITY: Transactional audit, outbox, delivery-log, and tenant notification fan-out helpers for notifications-overview-dispatch.
// FLOW: SuperadminNotificationsOverviewDispatchReadRepository -> overview-dispatch-write.helpers.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  DISPATCH_UUID_REGEX,
  type DispatchQueryExecutorLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-helpers.js';
import type {
  NotificationDispatchAuditContext,
  NotificationDispatchRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';

export async function writeDispatchAuditOutboxAndLogs(
  executor: DispatchQueryExecutorLike,
  record: NotificationDispatchRecord,
  audit: NotificationDispatchAuditContext,
): Promise<void> {
  if (audit.recordDeliveryLogs) {
    for (const ch of record.channels) {
      if (ch !== 'EMAIL' && ch !== 'SMS' && ch !== 'WHATSAPP') continue;
      const recipient = audit.recipientOverride || record.targetRecipient?.email || record.targetRecipient?.phone || record.targetAccount?.email || record.targetAccount?.phone || record.targetRecipient?.name || record.targetScope;
      // No external SMTP/SMS/WhatsApp transport is wired in this runtime; record honestly as PENDING (never fake 'SENT').
      await executor.query(`INSERT INTO public.superadmin_notifications_delivery_logs_records (id, channel, recipient, status, sent_at) VALUES ($1, $2, $3, 'PENDING', NOW())`, [randomUUID(), ch, String(recipient).slice(0, 200)]);
    }
  }

  const requestId = randomUUID();
  const eventId = randomUUID();
  const validResourceId = DISPATCH_UUID_REGEX.test(record.id) ? record.id : null;
  const aggregateId = validResourceId ?? randomUUID();

  let resolvedActorId: string | null = null;
  if (DISPATCH_UUID_REGEX.test(audit.actorId)) {
    const userRows = (await executor.query('SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [audit.actorId])) as Array<{ id: string }>;
    if (Array.isArray(userRows) && userRows.length > 0) resolvedActorId = audit.actorId;
  }

  await executor.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value, library_id)
     VALUES (gen_random_uuid(), $1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', 'NOTIFICATION', $4, $5, $6::jsonb, $7::jsonb, NULL)`,
    [resolvedActorId, audit.actorRole, audit.operation, validResourceId, requestId, audit.oldValue ? JSON.stringify(audit.oldValue) : null, JSON.stringify(record)],
  );
  await executor.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [eventId, audit.operation, aggregateId, JSON.stringify({ resourceId: record.id, channels: record.channels, status: record.status })],
  );
}

function mapTenantCategory(category: string): string {
  return category === 'PAYMENT_REMINDER' ? 'Finance' : 'Operations';
}

function normalizeTenantPriority(priority: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' {
  const upper = priority.trim().toUpperCase();
  return upper === 'LOW' || upper === 'MEDIUM' || upper === 'HIGH' || upper === 'URGENT' ? upper : 'MEDIUM';
}

function resolveTargetRolesJson(role: NotificationDispatchRecord['targetRole']): string {
  if (role === 'MEMBER') return JSON.stringify(['MEMBER']);
  if (role === 'LIBRARY_ADMIN') return JSON.stringify(['ADMIN']);
  if (role === 'BRANCH_MANAGER' || role === 'STAFF') return JSON.stringify(['MANAGER']);
  return JSON.stringify(['ADMIN', 'MANAGER', 'MEMBER']);
}

export async function fanOutToTenantNotifications(
  executor: DispatchQueryExecutorLike,
  record: NotificationDispatchRecord,
): Promise<void> {
  const deliversToTenantPortal =
    record.targetRole === 'ALL_ROLES' || record.targetRole === 'LIBRARY_ADMIN' ||
    record.targetRole === 'BRANCH_MANAGER' || record.targetRole === 'STAFF' || record.targetRole === 'MEMBER';
  if (!deliversToTenantPortal) return;

  let targets: Array<{ library_id: string; branch_id: string | null }> = [];
  if (record.targetScope === 'BRANCH_SPECIFIC' && record.targetAccountId && DISPATCH_UUID_REGEX.test(record.targetAccountId)) {
    targets = (await executor.query(
      `SELECT b.library_id::text AS library_id, b.id::text AS branch_id
       FROM public.branches b INNER JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
       WHERE b.id = $1::uuid AND b.deleted_at IS NULL LIMIT 1`,
      [record.targetAccountId],
    )) as Array<{ library_id: string; branch_id: string | null }>;
  } else if (record.targetScope === 'ACCOUNT_SPECIFIC' && record.targetAccountId && DISPATCH_UUID_REGEX.test(record.targetAccountId)) {
    targets = (await executor.query(
      `SELECT l.id::text AS library_id, br.id::text AS branch_id
       FROM public.libraries l LEFT JOIN public.branches br ON br.library_id = l.id AND br.deleted_at IS NULL
       WHERE l.id = $1::uuid AND l.deleted_at IS NULL
       UNION
       SELECT br.library_id::text AS library_id, br.id::text AS branch_id
       FROM public.branches br INNER JOIN public.libraries l ON l.id = br.library_id AND l.deleted_at IS NULL
       WHERE br.id = $1::uuid AND br.deleted_at IS NULL`,
      [record.targetAccountId],
    )) as Array<{ library_id: string; branch_id: string | null }>;
  } else if (record.targetScope === 'GLOBAL' || record.targetScope === 'ROLE_SPECIFIC') {
    targets = (await executor.query(
      `SELECT l.id::text AS library_id, br.id::text AS branch_id
       FROM public.libraries l LEFT JOIN public.branches br ON br.library_id = l.id AND br.deleted_at IS NULL
       WHERE l.deleted_at IS NULL`,
      [],
    )) as Array<{ library_id: string; branch_id: string | null }>;
  }
  if (!Array.isArray(targets) || targets.length === 0) return;

  const category = mapTenantCategory(record.category);
  const priority = normalizeTenantPriority(record.priority);
  const title = (record.title ?? 'Notification').trim().slice(0, 160);
  const message = (record.message ?? record.title ?? '').trim();
  const targetRolesJson = resolveTargetRolesJson(record.targetRole);
  const seen = new Set<string>();
  for (const target of targets) {
    if (!target.library_id) continue;
    const dedupeKey = `${target.library_id}:${target.branch_id ?? 'NULL'}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    await executor.query(
      `INSERT INTO public.admin_notifications (id, library_id, branch_id, title, message, category, priority, icon, action_link, is_read, target_roles)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, NULL, false, $9::jsonb)`,
      [randomUUID(), target.library_id, target.branch_id ?? null, title, message, category, priority, '📢', targetRolesJson],
    );
  }
}
