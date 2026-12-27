// RESPONSIBILITY: Shared SQL projection, branch-scoped joins, atomic audit_logs, and registered outbox helper.
// FLOW: repositories -> manager-members-directory-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerDirectoryActorContext } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DIR_SELECT_SQL = `
  m.id, m.branch_id, m.member_code, m.name, m.phone, m.email, m.category,
  pl.name AS plan_name, m.status::text AS status,
  m.join_date::text AS join_date, m.expiry_date::text AS expiry_date,
  s.seat_code, sh.name AS shift_name, lk.locker_code,
  m.address, m.dob::text AS dob, m.gender, m.department,
  m.college, m.preparation_for, m.remarks, m.floor,
  m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
  ref.name AS referred_by_name, m.documents,
  m.fee_status::text AS fee_status,
  COALESCE(m.due_fee_minor, 0)::bigint::text AS due_fee_minor,
  COALESCE((SELECT SUM(d.deposit_amount_minor - d.deduction_amount_minor)
              FROM public.admin_security_deposits d
             WHERE d.library_id = m.library_id AND d.branch_id = m.branch_id
               AND d.member_id = m.id AND d.status = 'HELD'::public.admin_security_deposits_status_enum
               AND d.deleted_at IS NULL), 0)::bigint::text AS held_deposit_minor
`;

export const DIR_JOINS_SQL = `
  FROM public.admin_members m
  LEFT JOIN public.admin_membership_plans pl
    ON pl.id = m.plan_id AND pl.library_id = m.library_id AND pl.deleted_at IS NULL
  LEFT JOIN public.admin_seats s
    ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh
    ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
  LEFT JOIN public.admin_lockers lk
    ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.branch_id = m.branch_id AND lk.deleted_at IS NULL
  LEFT JOIN public.admin_members ref
    ON ref.id = m.referred_by_member_id AND ref.library_id = m.library_id AND ref.branch_id = m.branch_id AND ref.deleted_at IS NULL
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export async function recordDirectoryAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerDirectoryActorContext;
    readonly libraryId: string;
    readonly resourceId: string;
    readonly operation: 'MEMBER_STATUS_UPDATED' | 'MEMBER_PROFILE_UPDATED' | 'MEMBER_GRADUATED';
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly outboxEvents: ReadonlyArray<Readonly<{ eventType: string; aggregateId: string; payload: Readonly<Record<string, unknown>> }>>;
  },
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_members', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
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
