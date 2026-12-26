// RESPONSIBILITY: Shared SQL projection, branch-scoped joins, atomic audit_logs, and registered outbox helper.
// FLOW: repositories -> manager-lockers-management-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerLockerActorContext } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const LOCKER_SELECT_SQL = `
  l.id AS uuid, l.branch_id, l.locker_code, l.status::text AS status,
  m.name AS student_name, m.member_code AS smart_id,
  COALESCE(s.seat_code, l.seat_number) AS seat_number,
  l.key_number, l.allotted_date::text AS allotted_date, l.expiry_date::text AS expiry_date,
  l.lost_key_reported, COALESCE(l.lost_key_fine_minor, 0)::bigint::text AS lost_key_fine_minor_text,
  COALESCE(dep.held_minor, 0)::bigint::text AS held_deposit_minor_text
`;

export const LOCKER_JOINS_SQL = `
  FROM public.admin_lockers l
  LEFT JOIN public.admin_members m
    ON m.id = l.allotted_member_id
   AND m.library_id = l.library_id
   AND m.branch_id = l.branch_id
   AND m.deleted_at IS NULL
  LEFT JOIN public.admin_seats s
    ON s.id = m.seat_id
   AND s.library_id = l.library_id
   AND s.branch_id = l.branch_id
   AND s.deleted_at IS NULL
  LEFT JOIN (
    SELECT library_id, branch_id, member_id,
           SUM(GREATEST(0, deposit_amount_minor - deduction_amount_minor))::bigint AS held_minor
      FROM public.admin_security_deposits
     WHERE status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
     GROUP BY library_id, branch_id, member_id
  ) dep
    ON dep.library_id = l.library_id
   AND dep.branch_id = l.branch_id
   AND dep.member_id = l.allotted_member_id
`;

export function toLockerUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export async function recordLockerAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerLockerActorContext;
    readonly libraryId: string;
    readonly resourceId: string;
    readonly operation: 'LOCKER_CREATED' | 'LOCKER_ALLOTTED' | 'LOCKER_RELEASED' | 'LOCKER_LOST_KEY_REPORTED';
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly outboxEvents: ReadonlyArray<Readonly<{ eventType: string; aggregateId: string; payload: Readonly<Record<string, unknown>> }>>;
  },
): Promise<void> {
  const actorId = toLockerUuidOrNull(input.actor.actorId);
  const requestId = toLockerUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_lockers', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [
      randomUUID(), actorId, input.actor.actorRole ?? null, input.operation,
      input.resourceId, requestId, input.libraryId,
      JSON.stringify(input.oldValue), JSON.stringify(input.newValue), input.detail.slice(0, 255),
    ],
  );

  for (const evt of input.outboxEvents) {
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(), randomUUID(), evt.eventType, evt.aggregateId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload }),
      ],
    );
  }
}
