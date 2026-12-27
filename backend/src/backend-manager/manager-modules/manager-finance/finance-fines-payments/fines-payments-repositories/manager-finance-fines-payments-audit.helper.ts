// RESPONSIBILITY: Shared SQL projection, redacted audit log writer, and registered outbox event helper for fines.
// FLOW: repositories -> manager-finance-fines-payments-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { MANAGER_FINES_PAYMENTS_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinesActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const FINE_SELECT_SQL = `
  f.id, f.branch_id AS "branchId", f.member_id AS "memberId",
  m.member_code AS "smartId", m.name AS "studentName",
  m.phone, m.email, pl.name AS "planName",
  f.payment_id AS "paymentId", p.receipt_number AS "receiptNumber",
  p.txn_id AS "txnId", p.mode::text AS "paymentMode",
  COALESCE(
    (SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st
      WHERE st.library_id = f.library_id AND st.deleted_at IS NULL
        AND p.received_by ~* '^[0-9a-f-]{36}$'
        AND (st.id::text = p.received_by OR st.master_user_id::text = p.received_by)
      LIMIT 1),
    (SELECT NULLIF(BTRIM(u.display_name), '') FROM public.users u
      WHERE u.deleted_at IS NULL AND p.received_by ~* '^[0-9a-f-]{36}$'
        AND u.id::text = p.received_by
      LIMIT 1),
    (SELECT NULLIF(BTRIM(u.email), '') FROM public.users u
      WHERE u.deleted_at IS NULL AND p.received_by ~* '^[0-9a-f-]{36}$'
        AND u.id::text = p.received_by
      LIMIT 1),
    p.received_by
  ) AS "collectedBy",
  f.fine_type::text AS "fineType",
  COALESCE(f.amount_minor, 0)::bigint::text AS "amountMinorText",
  COALESCE(f.waived_minor, 0)::bigint::text AS "waivedMinorText",
  COALESCE(f.paid_minor, 0)::bigint::text AS "paidMinorText",
  f.currency, f.days_overdue::int AS "daysOverdue",
  f.due_date::text AS "dueDate", f.waive_reason AS "waiveReason",
  f.status::text AS status, f.paid_at::text AS "paidAt",
  COALESCE(f.add_to_renewal, false) AS "addToRenewal"
`;

export const FINE_JOINS_SQL = `
  FROM public.manager_fines f
  JOIN public.admin_members m
    ON m.id = f.member_id AND m.library_id = f.library_id AND m.branch_id = f.branch_id AND m.deleted_at IS NULL
  LEFT JOIN public.admin_membership_plans pl
    ON pl.id = m.plan_id AND pl.library_id = f.library_id AND pl.deleted_at IS NULL
  LEFT JOIN public.admin_payments p
    ON p.id = f.payment_id AND p.library_id = f.library_id AND p.branch_id = f.branch_id AND p.deleted_at IS NULL
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Writes redacted audit_logs entry inside transaction; emits registered FINANCE.PAYMENT.CREATED when paymentId is supplied.
 */
export async function recordFineAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerFinesActorContext;
    readonly libraryId: string;
    readonly resourceType: 'manager_fines' | 'admin_payments';
    readonly resourceId: string;
    readonly operation: 'FINANCE_FINE_CREATED' | 'FINANCE_FINE_WAIVED' | 'FINANCE_FINE_COLLECTED';
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly paymentOutbox?: Readonly<{ paymentId: string; payload: Readonly<Record<string, unknown>> }>;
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

  if (input.paymentOutbox) {
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(),
        randomUUID(),
        MANAGER_FINES_PAYMENTS_EVENTS.PAYMENT_CREATED,
        input.paymentOutbox.paymentId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...input.paymentOutbox.payload }),
      ],
    );
  }
}
