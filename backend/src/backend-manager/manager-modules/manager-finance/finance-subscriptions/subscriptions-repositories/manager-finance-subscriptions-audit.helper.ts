// RESPONSIBILITY: Shared SQL projection, branch-scoped joins, redacted audit_logs, and registered outbox helper.
// FLOW: repositories -> manager-finance-subscriptions-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomBytes, randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerSubscriptionPaymentMode } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import type { ManagerSubscriptionActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SUB_SELECT_SQL = `
  sub.id, sub.branch_id AS "branchId", sub.member_id AS "memberId",
  m.member_code AS "smartId", m.name AS "studentName",
  sub.plan_id AS "planId", COALESCE(p.name, 'Manual / Custom') AS "planName",
  COALESCE(p.duration_days, 30) AS "planDurationDays",
  COALESCE(p.price_minor, 0)::bigint::text AS "planPriceMinorText",
  COALESCE(sh.name, 'Full Day') AS "shiftName",
  sub.start_date::text AS "startDate", sub.end_date::text AS "endDate",
  COALESCE(sub.base_amount_minor, 0)::bigint::text AS "baseAmountMinorText",
  COALESCE(sub.discount_minor, 0)::bigint::text AS "discountMinorText",
  COALESCE(sub.total_amount_minor, 0)::bigint::text AS "totalAmountMinorText",
  COALESCE(sub.paid_amount_minor, 0)::bigint::text AS "paidAmountMinorText",
  COALESCE(sub.due_amount_minor, 0)::bigint::text AS "dueAmountMinorText",
  sub.currency, sub.status::text AS status, m.status::text AS "memberStatus"
`;

export const SUB_JOINS_SQL = `
  FROM public.manager_member_subscriptions sub
  JOIN public.admin_members m
    ON m.id = sub.member_id
   AND m.library_id = sub.library_id
   AND m.branch_id = sub.branch_id
   AND m.deleted_at IS NULL
  LEFT JOIN public.admin_membership_plans p
    ON p.id = sub.plan_id
   AND p.library_id = sub.library_id
   AND p.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh
    ON sh.id = sub.shift_id
   AND sh.library_id = sub.library_id
   AND sh.branch_id = sub.branch_id
   AND sh.deleted_at IS NULL
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export async function recordSubscriptionAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerSubscriptionActorContext; readonly libraryId: string; readonly resourceId: string;
    readonly operation:
      | 'FINANCE_SUBSCRIPTION_CANCELLED'
      | 'FINANCE_SUBSCRIPTION_RENEWED'
      | 'FINANCE_SUBSCRIPTION_UPGRADED'
      | 'FINANCE_SUBSCRIPTION_BULK_NOTIFY';
    readonly detail: string; readonly oldValue: Readonly<Record<string, unknown>>; readonly newValue: Readonly<Record<string, unknown>>;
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
       'manager_member_subscriptions', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [randomUUID(), actorId, input.actor.actorRole ?? null, input.operation, input.resourceId, requestId, input.libraryId, JSON.stringify(input.oldValue), JSON.stringify(input.newValue), input.detail.slice(0, 255)],
  );
  for (const evt of input.outboxEvents) {
    await manager.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), evt.eventType, evt.aggregateId, JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload })],
    );
  }
}

const SUBSCRIPTION_ASSET_ACCOUNTS: Readonly<Record<string, string>> = Object.freeze({
  CASH: 'CASH_RECEIPTS', UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT',
});

export async function insertSubscriptionPayment(
  manager: EntityManager,
  input: {
    readonly libraryId: string; readonly branchId: string; readonly memberId: string; readonly couponId?: string | null;
    readonly prefix: 'RCP-SUB' | 'RCP-UPG'; readonly businessDate: string; readonly amountMinorText: string;
    readonly currency: string; readonly mode: ManagerSubscriptionPaymentMode; readonly referenceNo: string | null;
    readonly receivedBy: string; readonly remark: string;
    readonly planName?: string | null; readonly shiftName?: string | null;
    readonly periodStart?: string | null; readonly periodEnd?: string | null;
    readonly receivableSettledMinor?: bigint; readonly discountMinor?: bigint;
  },
): Promise<{ paymentId: string; receiptNumber: string }> {
  const paymentId = randomUUID();
  const receiptNumber = `${input.prefix}-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
  await manager.query(
    `INSERT INTO public.admin_payments (
       id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor,
       late_fee_minor, currency, mode, txn_id, received_by, status, remark,
       plan_name, shift_name, period_start, period_end
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint, 0, $9,
       $10::public.admin_payments_mode_enum, $11, $12, 'PAID'::public.admin_payments_status_enum, $13,
       $14, $15, $16::date, $17::date)`,
    [
      paymentId, input.libraryId, input.branchId, receiptNumber, input.memberId, input.couponId ?? null, input.businessDate,
      input.amountMinorText, input.currency, input.mode, input.referenceNo, input.receivedBy, input.remark.slice(0, 255),
      input.planName ?? null, input.shiftName ?? null, input.periodStart ?? null, input.periodEnd ?? null,
    ],
  );
  const amtBig = BigInt(input.amountMinorText);
  if (amtBig > 0n) {
    const assetAccount = SUBSCRIPTION_ASSET_ACCOUNTS[String(input.mode).toUpperCase()] ?? 'CASH_RECEIPTS';
    const rawAr = input.receivableSettledMinor ?? 0n;
    const arPart = rawAr > 0n ? (rawAr > amtBig ? amtBig : rawAr) : 0n;
    const revPart = amtBig - arPart;
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'SUBSCRIPTION', $4::uuid, $5::date, $6::uuid, $7, 'DEBIT', $8::bigint, $9)`,
      [randomUUID(), input.libraryId, input.branchId, paymentId, input.businessDate, journalId, assetAccount, amtBig.toString(), input.currency],
    );
    if (arPart > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'SUBSCRIPTION', $4::uuid, $5::date, $6::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $7::bigint, $8)`,
        [randomUUID(), input.libraryId, input.branchId, paymentId, input.businessDate, journalId, arPart.toString(), input.currency],
      );
    }
    if (revPart > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'SUBSCRIPTION', $4::uuid, $5::date, $6::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $7::bigint, $8)`,
        [randomUUID(), input.libraryId, input.branchId, paymentId, input.businessDate, journalId, revPart.toString(), input.currency],
      );
    }
  }
  const discBig = input.discountMinor ?? 0n;
  if (input.couponId && discBig > 0n) {
    const rawAr = input.receivableSettledMinor ?? 0n;
    const amtBig2 = BigInt(input.amountMinorText);
    const arLeftAfterCash = rawAr > amtBig2 ? rawAr - amtBig2 : 0n;
    const arDiscPart = discBig <= arLeftAfterCash ? discBig : arLeftAfterCash;
    const revDiscPart = discBig - arDiscPart;
    const discJournalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'PAYMENT_DISCOUNT', $4::uuid, $5::date, $6::uuid, 'COUPON_DISCOUNT_EXPENSE', 'DEBIT', $7::bigint, $8)`,
      [randomUUID(), input.libraryId, input.branchId, paymentId, input.businessDate, discJournalId, discBig.toString(), input.currency],
    );
    if (arDiscPart > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'PAYMENT_DISCOUNT', $4::uuid, $5::date, $6::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $7::bigint, $8)`,
        [randomUUID(), input.libraryId, input.branchId, paymentId, input.businessDate, discJournalId, arDiscPart.toString(), input.currency],
      );
    }
    if (revDiscPart > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'PAYMENT_DISCOUNT', $4::uuid, $5::date, $6::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $7::bigint, $8)`,
        [randomUUID(), input.libraryId, input.branchId, paymentId, input.businessDate, discJournalId, revDiscPart.toString(), input.currency],
      );
    }
  }
  return { paymentId, receiptNumber };
}
