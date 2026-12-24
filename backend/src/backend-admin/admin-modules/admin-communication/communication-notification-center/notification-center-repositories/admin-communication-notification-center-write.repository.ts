// RESPONSIBILITY: Parameterized write SQL queries for public.admin_notifications, audit_logs, and outbox_events.
// FLOW: AdminCommunicationNotificationCenterRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_NOTIFICATION_CENTER_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';

import { mapAdminNotificationRow } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import type {
  AdminNotificationAuditLogInput,
  AdminNotificationCreateInput,
  AdminNotificationOutboxEventInput,
  AdminNotificationSqlRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-types/admin-communication-notification-center.types.js';

const BRANCH_NAME_RETURNING = `COALESCE((SELECT b.name FROM public.branches b WHERE b.id = public.admin_notifications.branch_id AND b.library_id = public.admin_notifications.library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`;

const INSERT_SQL = `INSERT INTO public.admin_notifications (
  library_id, branch_id, title, message, category, priority, icon, action_link, is_read
) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::public.admin_notifications_priority_enum, $7, $8, false)
RETURNING *, ${BRANCH_NAME_RETURNING}`;

export async function insertAdminNotification(
  manager: EntityManager,
  input: AdminNotificationCreateInput,
): Promise<AdminCommunicationNotificationDomain> {
  const rows = extractReturningRows(
    await manager.query(INSERT_SQL, [
      input.libraryId,
      input.branchId,
      input.title,
      input.message,
      input.category,
      input.priority,
      input.icon,
      input.actionLink,
    ]),
  ) as AdminNotificationSqlRow[];
  return mapAdminNotificationRow(rows[0]!);
}

export async function markAdminNotificationReadRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminCommunicationNotificationDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING *, ${BRANCH_NAME_RETURNING}`,
      [libraryId, id, branchId ?? null],
    ),
  ) as AdminNotificationSqlRow[];
  return rows[0] ? mapAdminNotificationRow(rows[0]) : null;
}

export async function markAllAdminNotificationsReadRows(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<{ updatedCount: number }> {
  const params: unknown[] = [libraryId];
  let branchFilter = '';
  if (branchId) {
    params.push(branchId);
    branchFilter = ` AND branch_id = $${params.length}::uuid`;
  }
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND is_read = false AND deleted_at IS NULL
          AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb${branchFilter}
        RETURNING id`,
      params,
    ),
  ) as Array<{ id: string }>;
  return { updatedCount: rows.length };
}

export async function dismissAdminNotificationRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<{ deleted: true; id: string } | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_notifications
          SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id, branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  return rows[0] ? { deleted: true, id: rows[0].id } : null;
}

export async function insertNotificationAuditLog(manager: EntityManager, input: AdminNotificationAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_notification', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertNotificationOutboxEvent(manager: EntityManager, input: AdminNotificationOutboxEventInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.aggregateId,
      JSON.stringify(input.payload),
      ADMIN_NOTIFICATION_CENTER_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
