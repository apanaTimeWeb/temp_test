// RESPONSIBILITY: Shared SQL helpers for notification row locking, audit logs, outbox events, and projection.
// FLOW: repositories -> manager-communication-notification-center-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  ManagerCommunicationNotificationForbiddenException,
  ManagerCommunicationNotificationNotFoundException,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerNotificationActorContext,
  ManagerNotificationAuditEventInput,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const NOTIFICATION_SELECT_COLUMNS = `
  id, branch_id AS "branchId", title, message, category, priority::text AS priority,
  icon, action_link AS "actionLink", is_read AS "isRead", revision,
  target_roles AS "targetRoles", created_at::text AS "createdAt"
`;

export const NOTIFICATION_SELECT_COLUMNS_USER = `
  n.id, n.branch_id AS "branchId", n.title, n.message, n.category, n.priority::text AS priority,
  n.icon, n.action_link AS "actionLink", COALESCE(nr.is_read, false) AS "isRead", n.revision,
  n.target_roles AS "targetRoles", n.created_at::text AS "createdAt"
`;

export function unwrapReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return (Array.isArray(raw[0]) ? raw[0] : raw) as T[];
}

export function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Locks a live notification row for update and enforces actor branch ownership.
 */
export async function lockOwnedNotification(
  manager: EntityManager,
  libraryId: string,
  id: string,
  actor: ManagerNotificationActorContext,
  allowLibraryWide = true,
  userId?: string | null,
): Promise<{ id: string; branchId: string | null; isRead: boolean; revision: number }> {
  const locked = (userId
    ? await manager.query(
        `SELECT n.id, n.branch_id AS "branchId", COALESCE(nr.is_read, false) AS "isRead", n.revision
           FROM public.admin_notifications n
           LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid
          WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND n.deleted_at IS NULL AND nr.dismissed_at IS NULL
            AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
          FOR UPDATE OF n`,
        [libraryId, id, userId],
      )
    : await manager.query(
        `SELECT id, branch_id AS "branchId", is_read AS "isRead", revision
           FROM public.admin_notifications
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
            AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
          FOR UPDATE`,
        [libraryId, id],
      )) as Array<{ id: string; branchId: string | null; isRead: boolean; revision: number }>;

  const current = locked[0];
  if (!current) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
  if (actor.actorBranchId) {
    if (current.branchId === null) {
      if (!allowLibraryWide) {
        throw new ManagerCommunicationNotificationForbiddenException('Library-wide notifications cannot be modified from a single branch scope');
      }
    } else if (current.branchId.toLowerCase() !== actor.actorBranchId.toLowerCase()) {
      throw new ManagerCommunicationNotificationForbiddenException('Cross-branch notification access denied');
    }
  }
  return current;
}

export async function upsertUserNotificationReadSql(
  manager: EntityManager,
  libraryId: string,
  id: string,
  userId: string,
  isRead = true,
): Promise<unknown> {
  return manager.query(
    `WITH target AS (
       SELECT n.id, n.library_id, n.branch_id, n.title, n.message, n.category, n.priority, n.icon, n.action_link, n.revision, n.target_roles, n.created_at
         FROM public.admin_notifications n
        WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND n.deleted_at IS NULL
          AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
     ), upserted AS (
       INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
       SELECT t.library_id, t.id, $3::uuid, $4::boolean, CASE WHEN $4::boolean THEN NOW() ELSE NULL END, NULL FROM target t
       ON CONFLICT (notification_id, user_id) DO UPDATE
          SET is_read = $4::boolean,
              read_at = CASE WHEN $4::boolean THEN COALESCE(public.admin_notification_reads.read_at, NOW()) ELSE NULL END,
              updated_at = NOW()
       RETURNING notification_id
     )
     SELECT t.id, t.branch_id AS "branchId", t.title, t.message, t.category, t.priority,
            t.icon, t.action_link AS "actionLink", $4::boolean AS "isRead", t.revision, t.target_roles AS "targetRoles", t.created_at::text AS "createdAt"
       FROM target t INNER JOIN upserted u ON u.notification_id = t.id`,
    [libraryId, id, userId, isRead],
  );
}

export async function upsertAllUserNotificationsReadSql(manager: EntityManager, libraryId: string, userId: string, branchId?: string): Promise<unknown> {
  const params: unknown[] = [libraryId, userId];
  const branchClause = branchId ? ` AND (n.branch_id = $3::uuid OR n.branch_id IS NULL)` : '';
  if (branchId) params.push(branchId);
  return manager.query(
    `INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
     SELECT n.library_id, n.id, $2::uuid, true, NOW(), NULL
       FROM public.admin_notifications n
       LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $2::uuid
      WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND nr.dismissed_at IS NULL AND COALESCE(nr.is_read, false) = false
        AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb${branchClause}
     ON CONFLICT (notification_id, user_id) DO UPDATE
        SET is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW()), updated_at = NOW()
     RETURNING notification_id AS id`,
    params,
  );
}

export async function upsertUserNotificationDismissSql(manager: EntityManager, libraryId: string, id: string, userId: string): Promise<unknown> {
  return manager.query(
    `INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
     SELECT n.library_id, n.id, $3::uuid, true, NOW(), NOW()
       FROM public.admin_notifications n
      WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND n.deleted_at IS NULL
        AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
     ON CONFLICT (notification_id, user_id) DO UPDATE
        SET dismissed_at = COALESCE(public.admin_notification_reads.dismissed_at, NOW()),
            is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW()), updated_at = NOW()
     RETURNING notification_id AS id`,
    [libraryId, id, userId],
  );
}

/**
 * Persists a security audit entry and matching transactional outbox event in the caller transaction.
 */
export async function recordNotificationAuditAndOutbox(
  manager: EntityManager,
  input: ManagerNotificationAuditEventInput,
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_notifications', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [
      randomUUID(), actorId, input.actor.actorRole ?? null, input.operation,
      input.resourceId, requestId, input.libraryId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null,
      input.detail,
    ],
  );

  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(), randomUUID(), input.eventType, input.aggregateId,
      JSON.stringify({
        eventName: input.eventType,
        eventVersion: 1,
        tenantScope: { libraryId: input.libraryId, branchId: (input.payload.branchId as string | null | undefined) ?? null },
        aggregateId: input.aggregateId,
        actorId,
        requestId,
        occurredAt: new Date().toISOString(),
        correlationId: requestId,
        libraryId: input.libraryId,
        ...input.payload,
      }),
    ],
  );
}
