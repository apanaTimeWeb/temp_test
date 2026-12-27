// RESPONSIBILITY: Shared SQL projection, redacted audit log writer, and registered outbox event helper for deposits.
// FLOW: repositories -> manager-finance-security-deposits-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerDepositActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DEPOSIT_SELECT_SQL = `
  d.id, d.branch_id AS "branchId", d.member_id AS "memberId",
  m.member_code AS "smartId", m.name AS "studentName",
  COALESCE(d.deposit_amount_minor, 0)::bigint::text AS "depositAmountMinorText",
  COALESCE(d.deduction_amount_minor, 0)::bigint::text AS "deductionAmountMinorText",
  d.currency,
  COALESCE(
    NULLIF(BTRIM(collector_s.name), ''),
    NULLIF(BTRIM(collector_u.display_name), ''),
    NULLIF(BTRIM(collector_u.email), ''),
    NULLIF(BTRIM(d.collected_by), '')
  ) AS "collectedBy",
  d.deduction_reason AS "deductionReason",
  d.collected_date::text AS "collectedDate", d.refunded_date::text AS "refundedDate",
  d.seat_code AS "seatCode", d.status::text AS status,
  (SELECT lp.lost_key_fee_minor::bigint::text
     FROM public.admin_locker_policies lp
    WHERE lp.library_id = d.library_id
      AND lp.branch_id = d.branch_id
      AND lp.deleted_at IS NULL
    ORDER BY lp.updated_at DESC, lp.id DESC
    LIMIT 1) AS "lostKeyFeeMinorText"
`;

export const DEPOSIT_JOINS_SQL = `
  FROM public.admin_security_deposits d
  JOIN public.admin_members m
    ON m.id = d.member_id
   AND m.library_id = d.library_id
   AND m.branch_id = d.branch_id
   AND m.deleted_at IS NULL
  LEFT JOIN public.admin_staff collector_s
    ON collector_s.library_id = d.library_id
   AND collector_s.deleted_at IS NULL
   AND d.collected_by ~* '^[0-9a-f-]{36}$'
   AND (collector_s.id::text = d.collected_by OR collector_s.master_user_id::text = d.collected_by)
  LEFT JOIN public.users collector_u
    ON collector_u.deleted_at IS NULL
   AND d.collected_by ~* '^[0-9a-f-]{36}$'
   AND collector_u.id::text = d.collected_by
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Records a redacted audit_logs entry and registered outbox events inside the caller transaction.
 */
export async function recordDepositAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerDepositActorContext;
    readonly libraryId: string;
    readonly resourceId: string;
    readonly operation: 'FINANCE_DEPOSIT_COLLECTED' | 'FINANCE_DEPOSIT_DEDUCTED' | 'FINANCE_DEPOSIT_REFUNDED';
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly outboxEvents?: ReadonlyArray<Readonly<{ eventType: string; aggregateId: string; payload: Readonly<Record<string, unknown>> }>>;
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
       'admin_security_deposits', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      input.operation,
      input.resourceId,
      requestId,
      input.libraryId,
      JSON.stringify(input.oldValue),
      JSON.stringify(input.newValue),
      input.detail,
    ],
  );

  for (const evt of input.outboxEvents ?? []) {
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(),
        randomUUID(),
        evt.eventType,
        evt.aggregateId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload }),
      ],
    );
  }
}
