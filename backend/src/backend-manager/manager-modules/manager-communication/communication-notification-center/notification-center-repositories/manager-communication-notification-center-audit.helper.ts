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
  id, branch_id AS "branchId", title, message, category, priority,
  icon, action_link AS "actionLink", is_read AS "isRead", revision,
  created_at::text AS "createdAt"
`;

export function unwrapReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return (Array.isArray(raw[0]) ? raw[0] : raw) as T[];
}

function toUuidOrNull(value: string | undefined): string | null {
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
): Promise<{ id: string; branchId: string; isRead: boolean; revision: number }> {
  const locked = (await manager.query(
    `SELECT id, branch_id AS "branchId", is_read AS "isRead", revision
       FROM public.admin_notifications
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
      FOR UPDATE`,
    [libraryId, id],
  )) as Array<{ id: string; branchId: string; isRead: boolean; revision: number }>;

  const current = locked[0];
  if (!current) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
  if (actor.actorBranchId && current.branchId.toLowerCase() !== actor.actorBranchId.toLowerCase()) {
    throw new ManagerCommunicationNotificationForbiddenException('Cross-branch notification access denied');
  }
  return current;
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
      JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...input.payload }),
    ],
  );
}
