// RESPONSIBILITY: Shared SQL projection, branch-scoped join, atomic audit_logs, and registered outbox helper.
// FLOW: repositories -> manager-members-alumni-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { computeMemberTrustScore } from '@/core/utils/trust-score.utils.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAlumniActorContext } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ALUMNI_SELECT_SQL = `
  a.id, a.branch_id, a.member_id, m.member_code, m.name, m.phone,
  a.left_date::text AS left_date, a.duration_label, a.exam_name,
  a.current_status::text AS current_status, a.designation, a.testimonial,
  a.deposit_settlement_status::text AS deposit_settlement_status,
  COALESCE(a.deposit_amount_minor, 0)::bigint::text AS deposit_amount_minor_text,
  COALESCE((
    SELECT SUM(GREATEST(d.deposit_amount_minor - d.deduction_amount_minor, 0))
      FROM public.admin_security_deposits d
     WHERE d.library_id = a.library_id AND d.branch_id = a.branch_id
       AND d.member_id = a.member_id AND d.currency = a.currency
       AND d.status = 'HELD'::public.admin_security_deposits_status_enum
       AND d.deleted_at IS NULL
  ), 0)::bigint::text AS live_held_deposit_minor_text,
  a.currency
`;

export const ALUMNI_JOINS_SQL = `
  FROM public.manager_alumni_records a
  JOIN public.admin_members m
    ON m.id = a.member_id
   AND m.library_id = a.library_id
   AND m.branch_id = a.branch_id
   AND m.deleted_at IS NULL
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export async function recordAlumniAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerAlumniActorContext;
    readonly libraryId: string;
    readonly resourceId: string;
    readonly operation: 'MEMBER_ALUMNI_ARCHIVED' | 'MEMBER_ALUMNI_DELETED';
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
       'manager_alumni_records', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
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

/** Recomputes and upserts member payment reliability score in public.manager_member_trust_scores. */
export async function upsertMemberTrustScoreTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<void> {
  const aggRows = (await manager.query(
    `SELECT COUNT(*)::int AS total_promises,
            COALESCE(SUM(times_changed), 0)::int AS times_changed,
            COUNT(*) FILTER (WHERE status::text = 'FULFILLED')::int AS fulfilled_count,
            COUNT(*) FILTER (WHERE status::text = 'BROKEN')::int AS broken_count
       FROM public.manager_payment_promises
      WHERE library_id = $1::uuid AND branch_id = $3::uuid AND member_id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, memberId, branchId],
  )) as Array<{ total_promises: number; times_changed: number; fulfilled_count: number; broken_count: number }>;
  const agg = aggRows[0] ?? { total_promises: 0, times_changed: 0, fulfilled_count: 0, broken_count: 0 };
  const total = Number(agg.total_promises ?? 0);
  const changed = Number(agg.times_changed ?? 0);
  const fulfilled = Number(agg.fulfilled_count ?? 0);
  const broken = Number(agg.broken_count ?? 0);
  const { score, badge } = computeMemberTrustScore(changed, broken, fulfilled);

  await manager.query(
    `INSERT INTO public.manager_member_trust_scores (
       id, library_id, branch_id, member_id, trust_score, total_promises,
       times_changed, fulfilled_count, badge
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::int, $6::int,
       $7::int, $8::int, $9::public.manager_member_trust_scores_badge_enum
     )
     ON CONFLICT (library_id, member_id) DO UPDATE SET
       branch_id = EXCLUDED.branch_id,
       trust_score = EXCLUDED.trust_score,
       total_promises = EXCLUDED.total_promises,
       times_changed = EXCLUDED.times_changed,
       fulfilled_count = EXCLUDED.fulfilled_count,
       badge = EXCLUDED.badge,
       updated_at = NOW()`,
    [randomUUID(), libraryId, branchId, memberId, score, total, changed, fulfilled, badge],
  );
}
