// RESPONSIBILITY: Parameterized write SQL queries for public.admin_notifications, per-user admin_notification_reads, audit_logs, and outbox_events.
// FLOW: AdminCommunicationNotificationCenterRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_NOTIFICATION_CENTER_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';
import { mapAdminNotificationRow } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center.mapper.js';
import {
  markAllAdminNoticesReadRows,
  toggleAdminNoticeReadRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center-notices.helper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import type {
  AdminNotificationAuditLogInput,
  AdminNotificationCreateInput,
  AdminNotificationOutboxEventInput,
  AdminNotificationSqlRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-types/admin-communication-notification-center.types.js';

const BRANCH_NAME_RETURNING = `CASE WHEN public.admin_notifications.branch_id IS NULL THEN 'All Branches' ELSE COALESCE((SELECT b.name FROM public.branches b WHERE b.id = public.admin_notifications.branch_id AND b.library_id = public.admin_notifications.library_id AND b.deleted_at IS NULL LIMIT 1), 'Archived Branch') END AS branch_name`;
const BRANCH_NAME_ALIAS = `CASE WHEN n.branch_id IS NULL THEN 'All Branches' ELSE COALESCE((SELECT b.name FROM public.branches b WHERE b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL LIMIT 1), 'Archived Branch') END AS branch_name`;
const ADMIN_ROLE_PREDICATE_N = `COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;

const INSERT_SQL = `INSERT INTO public.admin_notifications (
  library_id, branch_id, title, message, category, priority, icon, action_link, is_read
) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::public.admin_notifications_priority_enum, $7, $8, false)
RETURNING *, ${BRANCH_NAME_RETURNING}`;

export async function insertAdminNotification(
  manager: EntityManager,
  input: AdminNotificationCreateInput,
): Promise<AdminCommunicationNotificationDomain> {
  const rows = extractReturningRows(await manager.query(INSERT_SQL, [
    input.libraryId, input.branchId, input.title, input.message,
    input.category, input.priority, input.icon, input.actionLink,
  ])) as AdminNotificationSqlRow[];
  return mapAdminNotificationRow(rows[0]!);
}

export async function markAdminNotificationReadRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  userId: string,
  branchId?: string,
): Promise<AdminCommunicationNotificationDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `WITH target AS (
         SELECT n.id, n.library_id, n.branch_id, n.title, n.message, n.category,
                n.priority, n.icon, n.action_link, n.created_at, n.updated_at, ${BRANCH_NAME_ALIAS}
           FROM public.admin_notifications n
          WHERE n.library_id = $1::uuid AND n.id = $2::uuid
            AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL)
            AND n.deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE_N}
       ), upserted AS (
         INSERT INTO public.admin_notification_reads (
           library_id, notification_id, user_id, is_read, read_at, dismissed_at
         )
         SELECT t.library_id, t.id, $4::uuid, true, NOW(), NULL FROM target t
         ON CONFLICT (notification_id, user_id) DO UPDATE
            SET is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW())
         RETURNING notification_id
       )
       SELECT t.*, true AS is_read FROM target t INNER JOIN upserted u ON u.notification_id = t.id`,
      [libraryId, id, branchId ?? null, userId],
    ),
  ) as AdminNotificationSqlRow[];
  return rows[0]
    ? mapAdminNotificationRow(rows[0])
    : toggleAdminNoticeReadRow(manager, libraryId, id, userId, true, branchId);
}

export async function markAdminNotificationUnreadRow(
  manager: EntityManager, libraryId: string, id: string, userId: string, branchId?: string,
): Promise<AdminCommunicationNotificationDomain | null> {
  const rows = extractReturningRows(await manager.query(
    `WITH target AS (
       SELECT n.id, n.library_id, n.branch_id, n.title, n.message, n.category, n.priority, n.icon, n.action_link, n.created_at, n.updated_at, ${BRANCH_NAME_ALIAS}
         FROM public.admin_notifications n
        WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL) AND n.deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE_N}
     ), upserted AS (
       INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
       SELECT t.library_id, t.id, $4::uuid, false, NULL, NULL FROM target t
       ON CONFLICT (notification_id, user_id) DO UPDATE SET is_read = false, read_at = NULL
       RETURNING notification_id
     )
     SELECT t.*, false AS is_read FROM target t INNER JOIN upserted u ON u.notification_id = t.id`,
    [libraryId, id, branchId ?? null, userId],
  )) as AdminNotificationSqlRow[];
  return rows[0]
    ? mapAdminNotificationRow(rows[0])
    : toggleAdminNoticeReadRow(manager, libraryId, id, userId, false, branchId);
}

export async function markAllAdminNotificationsReadRows(
  manager: EntityManager,
  libraryId: string,
  userId: string,
  branchId?: string,
): Promise<{ updatedCount: number }> {
  const params: unknown[] = [libraryId, userId];
  let branchFilter = '';
  if (branchId) {
    params.push(branchId);
    branchFilter = ` AND (n.branch_id = $${params.length}::uuid OR n.branch_id IS NULL)`;
  }
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_notification_reads (
         library_id, notification_id, user_id, is_read, read_at, dismissed_at
       )
       SELECT n.library_id, n.id, $2::uuid, true, NOW(), NULL
         FROM public.admin_notifications n
         LEFT JOIN public.admin_notification_reads nr
           ON nr.notification_id = n.id AND nr.user_id = $2::uuid
        WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL
          AND nr.dismissed_at IS NULL AND COALESCE(nr.is_read, n.is_read) = false
          AND ${ADMIN_ROLE_PREDICATE_N}${branchFilter}
       ON CONFLICT (notification_id, user_id) DO UPDATE
          SET is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW())
       RETURNING notification_id AS id`,
      params,
    ),
  ) as Array<{ id: string }>;
  const noticeUpdated = await markAllAdminNoticesReadRows(manager, libraryId, userId, branchId);
  return { updatedCount: rows.length + noticeUpdated };
}

export async function dismissAdminNotificationRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  userId: string,
  branchId?: string,
): Promise<{ deleted: true; id: string } | null> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_notification_reads (
         library_id, notification_id, user_id, is_read, read_at, dismissed_at
       )
       SELECT n.library_id, n.id, $4::uuid, true, NOW(), NOW()
         FROM public.admin_notifications n
        WHERE n.library_id = $1::uuid AND n.id = $2::uuid
          AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL)
          AND n.deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE_N}
       ON CONFLICT (notification_id, user_id) DO UPDATE
          SET dismissed_at = COALESCE(public.admin_notification_reads.dismissed_at, NOW()),
              is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW())
       RETURNING notification_id AS id`,
      [libraryId, id, branchId ?? null, userId],
    ),
  ) as Array<{ id: string }>;
  return rows[0] ? { deleted: true, id: rows[0].id } : null;
}

export async function insertNotificationAuditLog(manager: EntityManager, input: AdminNotificationAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value, detail
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_notifications', $6::text, $7::uuid, $8::jsonb, $9::jsonb, $10)`,
    [
      randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
      input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null, input.detail ?? null,
    ],
  );
}

export async function insertNotificationOutboxEvent(manager: EntityManager, input: AdminNotificationOutboxEventInput): Promise<void> {
  const envelope = {
    eventName: input.eventType,
    eventVersion: ADMIN_NOTIFICATION_CENTER_OUTBOX_SCHEMA_VERSION,
    tenantScope: {
      libraryId: input.libraryId ?? (typeof input.payload.libraryId === 'string' ? input.payload.libraryId : null),
      branchId: input.branchId ?? (typeof input.payload.branchId === 'string' ? input.payload.branchId : null),
    },
    aggregateId: input.aggregateId,
    actorId: input.actorId ?? (typeof input.payload.actorId === 'string' ? input.payload.actorId : null),
    requestId: input.requestId ?? null,
    occurredAt: new Date().toISOString(),
    correlationId: input.requestId ?? null,
    ...input.payload,
  };
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(envelope), ADMIN_NOTIFICATION_CENTER_OUTBOX_SCHEMA_VERSION],
  );
}
