// RESPONSIBILITY: Shared SQL projection, redacted audit log writer, and registered outbox event helper for renewals.
// FLOW: repositories -> manager-finance-renewals-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildRenewalSelectSql(dateParam: string): string {
  return `
    m.id, m.branch_id AS "branchId", m.member_code AS "smartId", m.name, m.phone,
    m.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
    COALESCE(p.price_minor, 0)::bigint::text AS "planPriceMinorText",
    COALESCE(m.due_fee_minor, p.price_minor, 0)::bigint::text AS "dueFeeMinorText",
    m.shift_id::text AS "shiftId",
    COALESCE((SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC) FROM public.admin_shifts sh2 WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))), sh.name, 'Full Day') AS "shiftName",
    COALESCE(sh.monthly_price_minor, 0)::bigint::text AS "shiftMonthlyPriceMinorText",
    COALESCE(s.seat_code, 'Unassigned') AS "seatCode",
    m.expiry_date::text AS "expiryDate",
    (
      SELECT MAX(pay.payment_date)::text
        FROM public.admin_payments pay
       WHERE pay.library_id = m.library_id
         AND pay.branch_id = m.branch_id
         AND pay.member_id = m.id
         AND pay.status::text = 'PAID'
         AND pay.deleted_at IS NULL
    ) AS "lastPaymentDate",
    (m.expiry_date - ${dateParam}::date)::int AS "daysLeft",
    m.status::text AS status,
    (m.seat_id IS NULL) AS "isSeatReleased",
    m.currency
  `;
}

export const RENEWAL_JOINS_SQL = `
  FROM public.admin_members m
  LEFT JOIN public.admin_membership_plans p
    ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh
    ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
  LEFT JOIN public.admin_seats s
    ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Records a redacted audit_logs entry and zero or more registered outbox events inside the transaction.
 */
export async function recordRenewalAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerRenewalsActorContext;
    readonly libraryId: string;
    readonly resourceType: 'admin_members' | 'admin_notifications' | 'admin_seats';
    readonly resourceId: string;
    readonly operation:
      | 'FINANCE_MEMBER_RENEWED'
      | 'FINANCE_RENEWAL_REMINDER'
      | 'FINANCE_SEAT_RELEASED'
      | 'FINANCE_SEATS_AUTO_RELEASED'
      | 'FINANCE_RENEWAL_BULK_IMPORT'
      | 'FINANCE_RENEWAL_BULK_NOTIFY';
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
       $11, $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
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
      input.resourceType,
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
