// RESPONSIBILITY: Parameterized write SQL queries for payments, member balances, coupons, double-entry ledger, audit, and outbox.
// FLOW: AdminFinancePaymentsRepository -> write.repository.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import {
  AdminFinancePaymentsConflictException,
  AdminFinancePaymentsTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import {
  postCouponDiscountLedger,
  redeemCouponAndComputeDiscount,
  reverseCouponAndLedger,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-coupon.helper.js';
import { postPaymentRevenueJournal } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-journal.helper.js';
import { syncPromisesAndTrustScoreTx } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-promise-sync.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinancePaymentAuditLogInput,
  AdminFinancePaymentCreateInput,
  AdminFinancePaymentOutboxEventInput,
  AdminPaymentDbRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

const RETURNING_PAYMENT_SQL = `RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, receipt_number,
  member_id::text AS member_id,
  (SELECT m.name FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
  (SELECT m.member_code FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
  (SELECT m.phone FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
  (SELECT m.email FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_email,
  (SELECT b.name FROM public.branches b WHERE b.id = public.admin_payments.branch_id AND b.library_id = public.admin_payments.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  coupon_id::text AS coupon_id, payment_date::text AS payment_date,
  amount_minor::text AS amount_minor, late_fee_minor::text AS late_fee_minor, currency,
  mode, txn_id, received_by, status, remark,
  plan_name, shift_name, period_start::text AS period_start, period_end::text AS period_end, created_at`;

export async function insertPaymentAndSyncLedger(
  manager: EntityManager,
  input: AdminFinancePaymentCreateInput,
): Promise<AdminPaymentDbRow> {
  const receiptNumber = `REC-${input.paymentDate.slice(0, 4)}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const mRows = (await manager.query(
    `SELECT m.id::text AS id, m.currency, COALESCE(m.due_fee_minor, 0)::text AS due_fee_minor,
            mp.name AS plan_name, sh.name AS shift_name,
            COALESCE(sub.start_date, m.join_date)::text AS period_start,
            COALESCE(sub.end_date, m.expiry_date)::text AS period_end
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans mp ON mp.id = m.plan_id AND mp.library_id = m.library_id AND mp.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT s.start_date, s.end_date FROM public.manager_member_subscriptions s
          WHERE s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.member_id = m.id
            AND s.status::text = 'ACTIVE' AND s.deleted_at IS NULL
          ORDER BY s.end_date DESC, s.created_at DESC LIMIT 1
       ) sub ON true
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL
      FOR UPDATE OF m`,
    [input.libraryId, input.branchId, input.memberId],
  )) as Array<{ id: string; currency?: string | null; due_fee_minor?: string | null; plan_name?: string | null; shift_name?: string | null; period_start?: Date | string | null; period_end?: Date | string | null }>;
  if (mRows[0]?.currency && mRows[0].currency.toUpperCase() !== input.currency.toUpperCase()) {
    throw new AdminFinancePaymentsConflictException('FINANCE.PAYMENT.CURRENCY_MISMATCH');
  }
  const lockedDayRows = (await manager.query(
    `SELECT id FROM public.admin_daily_settlements
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
        AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
    [input.libraryId, input.branchId, input.paymentDate.slice(0, 10)],
  )) as Array<{ id: string }>;
  if (lockedDayRows.length > 0) {
    throw new AdminFinancePaymentsConflictException('FINANCE.PAYMENT.SETTLED_DAY_LOCKED');
  }
  const snapPlan = mRows[0]?.plan_name ?? null;
  const snapShift = mRows[0]?.shift_name ?? null;
  const snapStart = mRows[0]?.period_start ? String(mRows[0].period_start).slice(0, 10) : null;
  const snapEnd = mRows[0]?.period_end ? String(mRows[0].period_end).slice(0, 10) : null;
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_payments
         (id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor, late_fee_minor,
          currency, mode, txn_id, received_by, status, remark, revision, plan_name, shift_name, period_start, period_end)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint, $9::bigint,
               $10, $11::public.admin_payments_mode_enum, $12, $13, 'PAID'::public.admin_payments_status_enum, $14, 0, $15, $16, $17::date, $18::date)
       ${RETURNING_PAYMENT_SQL}`,
      [randomUUID(), input.libraryId, input.branchId, receiptNumber, input.memberId, input.couponId, input.paymentDate, String(input.amountMinor), String(input.lateFeeMinor), input.currency, input.mode, input.txnId, input.receivedBy, input.remark, snapPlan, snapShift, snapStart, snapEnd],
    ),
  ) as AdminPaymentDbRow[];
  if (!rows[0]) throw new AdminFinancePaymentsTransactionFailedException();

  const currentDueMinor = mRows[0]?.due_fee_minor != null ? BigInt(mRows[0].due_fee_minor) : null;
  const couponCreditMinor = await redeemCouponAndComputeDiscount(manager, input, currentDueMinor);
  const totalMinor = BigInt(input.amountMinor) + BigInt(input.lateFeeMinor);
  const dueReductionMinor = BigInt(input.amountMinor) + couponCreditMinor;
  const newDueMinor = currentDueMinor !== null ? (currentDueMinor > dueReductionMinor ? currentDueMinor - dueReductionMinor : 0n) : null;
  await manager.query(`UPDATE public.admin_members SET total_paid_minor = total_paid_minor + $3::bigint, due_fee_minor = GREATEST(0, due_fee_minor - $4::bigint), fee_status = (CASE WHEN GREATEST(0, due_fee_minor - $4::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::public.admin_members_fee_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE library_id = $1::uuid AND branch_id = $5::uuid AND id = $2::uuid AND deleted_at IS NULL`, [input.libraryId, input.memberId, totalMinor.toString(), dueReductionMinor.toString(), input.branchId]);
  await manager.query(
    `UPDATE public.manager_member_subscriptions
        SET paid_amount_minor = paid_amount_minor + $3::bigint,
            discount_minor = discount_minor + $5::bigint,
            due_amount_minor = GREATEST(0, due_amount_minor - ($3::bigint + $5::bigint)),
            updated_at = CURRENT_TIMESTAMP
      WHERE id = (
        SELECT id FROM public.manager_member_subscriptions
         WHERE library_id = $1::uuid AND branch_id = $4::uuid AND member_id = $2::uuid
           AND status::text = 'ACTIVE' AND deleted_at IS NULL
         ORDER BY end_date DESC, created_at DESC LIMIT 1
      )`,
    [input.libraryId, input.memberId, String(input.amountMinor), input.branchId, couponCreditMinor.toString()],
  );

  await syncPromisesAndTrustScoreTx(
    manager, input.libraryId, input.branchId, input.memberId, input.paymentDate, dueReductionMinor, newDueMinor,
  );

  const arSettledMinor = currentDueMinor !== null && currentDueMinor > 0n
    ? (BigInt(input.amountMinor) > currentDueMinor ? currentDueMinor : BigInt(input.amountMinor))
    : 0n;
  await postPaymentRevenueJournal(manager, {
    libraryId: input.libraryId, branchId: input.branchId, paymentId: rows[0].id, paymentDate: input.paymentDate,
    sourceType: 'PAYMENT', mode: input.mode, amountMinor: BigInt(input.amountMinor), receivableSettledMinor: arSettledMinor, lateFeeMinor: BigInt(input.lateFeeMinor), currency: input.currency,
  });
  await postCouponDiscountLedger(manager, input, rows[0].id, couponCreditMinor);
  return rows[0];
}

export async function reversePaymentAndPostJournal(
  manager: EntityManager,
  libraryId: string,
  paymentId: string,
  branchId?: string,
): Promise<AdminPaymentDbRow | null> {
  // Lock payment row first so concurrent refund creation/reversal cannot race (TOCTOU fix).
  const lockedRows = (await manager.query(
    `SELECT id::text AS id, branch_id::text AS branch_id, payment_date::text AS payment_date FROM public.admin_payments
      WHERE library_id = $1::uuid AND id = $2::uuid
        AND ($3::uuid IS NULL OR branch_id = $3::uuid)
        AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, paymentId, branchId ?? null],
  )) as Array<{ id: string; branch_id: string; payment_date: string }>;
  if (!lockedRows[0]) return null;
  const tzRowsPre = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text AS tenant_today
       FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
    [libraryId],
  )) as Array<{ tenant_today?: string | null }>;
  const reversalDate = tzRowsPre[0]?.tenant_today ? String(tzRowsPre[0].tenant_today).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const lockedRevDayRows = (await manager.query(
    `SELECT id FROM public.admin_daily_settlements
      WHERE library_id = $1::uuid AND branch_id = $2::uuid
        AND settlement_date IN ($3::date, $4::date)
        AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
    [libraryId, lockedRows[0].branch_id, String(lockedRows[0].payment_date).slice(0, 10), reversalDate],
  )) as Array<{ id: string }>;
  if (lockedRevDayRows.length > 0) {
    throw new AdminFinancePaymentsConflictException('FINANCE.PAYMENT.SETTLED_DAY_LOCKED');
  }
  const activeRefundRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_refunds
      WHERE library_id = $1::uuid AND payment_id = $2::uuid
        AND status::text IN ('PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED')
        AND deleted_at IS NULL LIMIT 1`,
    [libraryId, paymentId],
  )) as Array<{ id: string }>;
  if (activeRefundRows[0]) {
    throw new AdminFinancePaymentsConflictException('FINANCE.PAYMENT.HAS_ACTIVE_REFUND');
  }
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_payments
          SET status = 'REVERSED'::public.admin_payments_status_enum,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL
        ${RETURNING_PAYMENT_SQL}`,
      [libraryId, paymentId, branchId ?? null],
    ),
  ) as AdminPaymentDbRow[];
  const rev = rows[0];
  if (!rev) return null;

  const reversedDiscountMinor = await reverseCouponAndLedger(manager, libraryId, rev, reversalDate);
  const dueRestoreMinor = BigInt(rev.amount_minor) + reversedDiscountMinor;
  const totalMinor = BigInt(rev.amount_minor) + BigInt(rev.late_fee_minor ?? '0');
  await manager.query(`UPDATE public.admin_members SET total_paid_minor = GREATEST(0, total_paid_minor - $3::bigint), due_fee_minor = due_fee_minor + $4::bigint, fee_status = (CASE WHEN due_fee_minor + $4::bigint > 0 THEN 'DUE' ELSE 'PAID' END)::public.admin_members_fee_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE library_id = $1::uuid AND branch_id = $5::uuid AND id = $2::uuid AND deleted_at IS NULL`, [libraryId, rev.member_id, totalMinor.toString(), dueRestoreMinor.toString(), rev.branch_id]);
  // Update only the latest active subscription (never corrupt historical/multiple active subscriptions).
  await manager.query(
    `UPDATE public.manager_member_subscriptions
        SET paid_amount_minor = GREATEST(0, paid_amount_minor - $3::bigint),
            discount_minor = GREATEST(0, discount_minor - $5::bigint),
            due_amount_minor = due_amount_minor + ($3::bigint + $5::bigint),
            updated_at = CURRENT_TIMESTAMP
      WHERE id = (
        SELECT id FROM public.manager_member_subscriptions
         WHERE library_id = $1::uuid AND branch_id = $4::uuid AND member_id = $2::uuid
           AND status::text IN ('ACTIVE', 'EXPIRED') AND deleted_at IS NULL
         ORDER BY end_date DESC, created_at DESC LIMIT 1
      )`,
    [libraryId, rev.member_id, String(rev.amount_minor), rev.branch_id, reversedDiscountMinor.toString()],
  );

  // Soft-reverse join-table partial fine allocations (never hard-DELETE ledger rows).
  const fineAllocRows = (await manager.query(
    `SELECT id::text AS id, fine_id::text AS fine_id, amount_minor::text AS amount_minor, currency
       FROM public.manager_fine_payments
      WHERE library_id = $1::uuid AND payment_id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, rev.id],
  )) as Array<{ id: string; fine_id: string; amount_minor: string; currency?: string | null }>;
  for (const alloc of fineAllocRows) {
    if (alloc.currency && rev.currency && alloc.currency.toUpperCase() !== rev.currency.toUpperCase()) {
      throw new AdminFinancePaymentsConflictException('FINANCE.PAYMENT.CURRENCY_MISMATCH');
    }
    await manager.query(
      `UPDATE public.manager_fines
          SET paid_minor = GREATEST(0, COALESCE(paid_minor, 0) - $3::bigint),
              payment_id = CASE WHEN payment_id = $4::uuid THEN NULL ELSE payment_id END,
              paid_at = CASE WHEN GREATEST(0, COALESCE(paid_minor, 0) - $3::bigint) + COALESCE(waived_minor, 0) < amount_minor THEN NULL ELSE paid_at END,
              status = (CASE
                WHEN GREATEST(0, COALESCE(paid_minor, 0) - $3::bigint) + COALESCE(waived_minor, 0) >= amount_minor THEN 'PAID'
                WHEN GREATEST(0, COALESCE(paid_minor, 0) - $3::bigint) + COALESCE(waived_minor, 0) > 0 THEN 'PARTIAL'
                ELSE 'PENDING'
              END)::public.manager_fines_status_enum,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, alloc.fine_id, alloc.amount_minor, rev.id],
    );
    await manager.query(
      `UPDATE public.manager_fine_payments
          SET deleted_at = NOW(), reversed_by = $4
        WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, alloc.id, rev.branch_id, 'PAYMENT_REVERSAL'],
    );
  }
  await manager.query(
    `UPDATE public.manager_fines
        SET payment_id = NULL,
            paid_minor = 0,
            paid_at = NULL,
            status = (CASE WHEN COALESCE(waived_minor, 0) > 0 THEN 'PARTIAL' ELSE 'PENDING' END)::public.manager_fines_status_enum,
            updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND payment_id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, rev.id],
  );

  // Mirror original journal split (AR vs MEMBER_FEE_REVENUE) across Admin & Manager source types so books net cleanly to 0.
  const origArRows = (await manager.query(
    `SELECT COALESCE(SUM(amount_minor_units), 0)::text AS ar_minor
       FROM public.ledger_entries
      WHERE library_id = $1::uuid
        AND source_type IN ('PAYMENT', 'ADMISSION', 'GROUP_ADMISSION', 'RENEWAL', 'SUBSCRIPTION')
        AND source_id = $2::uuid
        AND account_id = 'ACCOUNTS_RECEIVABLE' AND direction = 'CREDIT'`,
    [libraryId, rev.id],
  )) as Array<{ ar_minor?: string | null }>;
  const origArMinor = BigInt(origArRows[0]?.ar_minor ?? '0');

  await postPaymentRevenueJournal(manager, {
    libraryId, branchId: rev.branch_id, paymentId: rev.id, paymentDate: reversalDate,
    sourceType: 'PAYMENT_REVERSAL', mode: rev.mode, amountMinor: BigInt(rev.amount_minor), receivableSettledMinor: origArMinor, lateFeeMinor: BigInt(rev.late_fee_minor ?? '0'), currency: rev.currency,
  });
  return rev;
}

export async function insertPaymentAuditLog(manager: EntityManager, input: AdminFinancePaymentAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_payment', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertPaymentOutboxEvent(manager: EntityManager, input: AdminFinancePaymentOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::integer, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION],
  );
}
