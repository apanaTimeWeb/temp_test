// RESPONSIBILITY: Shared SQL projection, redacted audit log writer, and registered outbox event helper for PTPs.
// FLOW: repositories -> manager-finance-payment-promises-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { computeMemberTrustScore } from '@/core/utils/trust-score.utils.js';

import { MANAGER_PAYMENT_PROMISES_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerPtpActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildPtpSelectSql(dateParam: string): string {
  return `
    p.id, p.branch_id AS "branchId", p.member_id AS "memberId",
    m.member_code AS "smartId", m.name AS "studentName", m.phone,
    COALESCE(p.promised_amount_minor, 0)::bigint::text AS "promisedAmountMinorText",
    p.currency, p.expected_date::text AS "expectedDate",
    (p.expected_date - ${dateParam}::date)::int AS "daysUntilDue",
    p.times_changed::int AS "timesChanged",
    CASE WHEN p.status::text = 'PENDING' AND p.expected_date < ${dateParam}::date THEN 'OVERDUE' ELSE p.status::text END AS status,
    p.fulfilled_date::text AS "fulfilledDate", p.notes
  `;
}

export const PTP_JOINS_SQL = `
  FROM public.manager_payment_promises p
  JOIN public.admin_members m
    ON m.id = p.member_id
   AND m.library_id = p.library_id
   AND m.branch_id = p.branch_id
   AND m.deleted_at IS NULL
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Records a redacted audit_logs entry inside the transaction; emits FINANCE.PAYMENT.CREATED when paymentOutbox is set.
 */
export async function recordPtpAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerPtpActorContext;
    readonly libraryId: string;
    readonly resourceType: 'manager_payment_promises' | 'admin_payments';
    readonly resourceId: string;
    readonly operation: 'FINANCE_PTP_CREATED' | 'FINANCE_PTP_UPDATED' | 'FINANCE_PTP_FULFILLED';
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
        MANAGER_PAYMENT_PROMISES_EVENTS.PAYMENT_CREATED,
        input.paymentOutbox.paymentId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...input.paymentOutbox.payload }),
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

/** Checks canonical active blacklist status for a member within tenant/branch scope. */
export async function isPtpMemberBlacklistedTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  phone: string | null | undefined,
  businessDate: string,
): Promise<boolean> {
  const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries bl
      WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $5::date)
        AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $3::uuid)
        AND (bl.member_id = $2::uuid OR ($4::text <> '' AND LENGTH($4::text) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $4::text))
      LIMIT 1`,
    [libraryId, memberId, branchId, digits, businessDate],
  )) as Array<{ id: string }>;
  return rows.length > 0;
}
