// RESPONSIBILITY: Shared SQL projections, audit logs, and registered outbox events for finance auto-suspend.
// FLOW: repositories -> manager-finance-auto-suspend-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerAutoSuspendActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-types/manager-finance-auto-suspend.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildAutoSuspendSelect(datePlaceholder: string, reasonExpr: string): string {
  return `
    m.id,
    m.branch_id AS "branchId",
    m.member_code AS "smartId",
    m.name AS "studentName",
    m.phone,
    s.seat_code AS "seatCode",
    COALESCE((
      SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
        FROM public.admin_shifts sh2
       WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
         AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
    ), sh.name, 'Full Day') AS shift,
    (SELECT MAX(p.payment_date)::text
       FROM public.admin_payments p
      WHERE p.library_id = m.library_id
        AND p.branch_id = m.branch_id
        AND p.member_id = m.id
        AND p.deleted_at IS NULL
        AND p.status::text IN ('PAID', 'COMPLETED')) AS "lastPaymentDate",
    CASE
      WHEN m.expiry_date IS NOT NULL AND m.expiry_date < ${datePlaceholder}::date
        THEN GREATEST(0, ${datePlaceholder}::date - m.expiry_date)::int
      ELSE COALESCE(m.consecutive_absent_days, 0)::int
    END AS "daysOverdue",
    CASE
      WHEN m.status::text = 'SUSPENDED'
        THEN COALESCE(m.suspended_since::date::text, m.status_changed_at::date::text)
      ELSE NULL
    END AS "suspendedSince",
    m.status::text AS status,
    m.fee_status::text AS "feeStatus",
    COALESCE(m.due_fee_minor, 0)::bigint::text AS "dueFeeMinorText",
    COALESCE(m.consecutive_absent_days, 0)::int AS "consecutiveAbsentDays",
    m.expiry_date::text AS "expiryDate",
    EXISTS (
      SELECT 1 FROM public.manager_payment_promises pp
       WHERE pp.library_id = m.library_id AND pp.branch_id = m.branch_id AND pp.member_id = m.id
         AND pp.status::text IN ('PENDING', 'OVERDUE') AND pp.expected_date >= ${datePlaceholder}::date
         AND pp.deleted_at IS NULL
    ) AS "hasActivePaymentPromise",
    ${reasonExpr} AS reason
  `;
}

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Records a redacted audit entry and registered outbox event inside the caller transaction.
 */
export async function recordAutoSuspendAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerAutoSuspendActorContext;
    readonly libraryId: string;
    readonly memberId: string;
    readonly operation: string;
    readonly eventType: string;
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly payload: Readonly<Record<string, unknown>>;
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
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      input.operation,
      input.memberId,
      requestId,
      input.libraryId,
      JSON.stringify(input.oldValue),
      JSON.stringify(input.newValue),
      input.detail,
    ],
  );

  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.memberId,
      JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...input.payload }),
    ],
  );
}
