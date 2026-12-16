// RESPONSIBILITY: Repository for TENANT_DB admin_payments + member ledger sync (Rule 7).
// FLOW: AdminFinancePaymentsService -> AdminFinancePaymentsRepository -> PostgreSQL (admin_payments, admin_members, admin_coupons, ledger_entries)

import { randomInt, randomUUID } from 'node:crypto';

import { ConflictException, Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminFinancePaymentsConflictException } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';
import {
  AdminFinancePaymentsMapper,
  type AdminPaymentDbRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';

@Injectable()
export class AdminFinancePaymentsRepository {
  constructor(private readonly mapper: AdminFinancePaymentsMapper) {}

  /**
   * [Scope: TENANT_DB] Lists payments for tenant/branch with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    mode?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminFinancePaymentDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND p.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND p.status = $${params.length}`;
    }
    if (mode) {
      params.push(mode);
      whereSql += ` AND p.mode = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (p.receipt_number ILIKE $${idx} OR COALESCE(p.txn_id, '') ILIKE $${idx} OR COALESCE(p.remark, '') ILIKE $${idx} OR COALESCE(m.name, '') ILIKE $${idx} OR COALESCE(m.member_code, '') ILIKE $${idx})`;
    }

    const fromJoinSql = `
       FROM public.admin_payments p
       LEFT JOIN public.admin_members m ON m.id = p.member_id AND m.library_id = p.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.branches b ON b.id = p.branch_id AND b.library_id = p.library_id AND b.deleted_at IS NULL`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total${fromJoinSql}${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT p.id::text AS id, p.library_id::text AS library_id, p.branch_id::text AS branch_id, p.receipt_number,
              p.member_id::text AS member_id, m.name AS student_name, m.member_code AS smart_id,
              m.phone AS student_phone, m.email AS student_email, b.name AS branch_name,
              p.coupon_id::text AS coupon_id, p.payment_date::text AS payment_date,
              p.amount_minor::text AS amount_minor, p.late_fee_minor::text AS late_fee_minor, p.currency,
              p.mode, p.txn_id, p.received_by, p.status, p.remark, p.created_at${fromJoinSql}${whereSql}
       ORDER BY p.payment_date DESC, p.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminPaymentDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Verifies member belongs to tenant & branch.
   */
  async memberExists(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_members
       WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, memberId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Records a payment and updates member total_paid_minor / due_fee_minor / coupon count.
   */
  async createPayment(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      memberId: string;
      couponId: string | null;
      paymentDate: string;
      amountMinor: number;
      lateFeeMinor: number;
      currency: string;
      mode: string;
      txnId: string | null;
      receivedBy: string | null;
      remark: string | null;
    },
  ): Promise<AdminFinancePaymentDomain> {
    const receiptNumber = `REC-${new Date().getUTCFullYear()}-${randomInt(10000, 99999)}`;
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_payments
        (id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor, late_fee_minor,
         currency, mode, txn_id, received_by, status, remark, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint, $9::bigint,
               $10, $11, $12, $13, 'PAID', $14, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, receipt_number,
                 member_id::text AS member_id,
                 (SELECT name FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS student_name,
                 (SELECT member_code FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS smart_id,
                 (SELECT phone FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS student_phone,
                 (SELECT email FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS student_email,
                 (SELECT name FROM public.branches WHERE id = admin_payments.branch_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS branch_name,
                 coupon_id::text AS coupon_id, payment_date::text AS payment_date,
                 amount_minor::text AS amount_minor, late_fee_minor::text AS late_fee_minor, currency,
                 mode, txn_id, received_by, status, remark, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        receiptNumber,
        input.memberId,
        input.couponId,
        input.paymentDate,
        String(input.amountMinor),
        String(input.lateFeeMinor),
        input.currency,
        input.mode,
        input.txnId,
        input.receivedBy,
        input.remark,
      ],
    )) as AdminPaymentDbRow[];

    if (!rows[0]) throw new InternalServerErrorException('PAYMENT_INSERT_EMPTY_RESULT');

    await manager.query(
      `UPDATE public.admin_members
       SET total_paid_minor = total_paid_minor + $3::bigint,
           due_fee_minor = GREATEST(0, due_fee_minor - $3::bigint),
           fee_status = (CASE WHEN GREATEST(0, due_fee_minor - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::admin_members_fee_status_enum,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, input.memberId, String(input.amountMinor)],
    );

    if (input.couponId) {
      const redeemed = extractReturningRows(await manager.query(
        `UPDATE public.admin_coupons
         SET used_count = used_count + 1, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND id = $2::uuid AND used_count < max_uses AND deleted_at IS NULL
         RETURNING id`,
        [input.libraryId, input.couponId],
      )) as Array<{ id: string }>;
      if (redeemed.length === 0) {
        throw new ConflictException('FINANCE.COUPON.REDEMPTION_FAILED');
      }
    }

    const totalMinor = BigInt(input.amountMinor) + BigInt(input.lateFeeMinor);
    if (totalMinor > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), input.libraryId, journalId, totalMinor.toString(), input.currency, randomUUID()],
      );
    }

    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Reverses a payment record scoped to libraryId & branchId, compensates member balance & posts reversal journal.
   */
  async reversePayment(manager: EntityManager, libraryId: string, paymentId: string, branchId?: string): Promise<AdminFinancePaymentDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_payments
       SET status = 'REVERSED', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND status IN ('PAID', 'COMPLETED') AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, receipt_number,
                 member_id::text AS member_id,
                 (SELECT name FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS student_name,
                 (SELECT member_code FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS smart_id,
                 (SELECT phone FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS student_phone,
                 (SELECT email FROM public.admin_members WHERE id = admin_payments.member_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS student_email,
                 (SELECT name FROM public.branches WHERE id = admin_payments.branch_id AND library_id = admin_payments.library_id AND deleted_at IS NULL LIMIT 1) AS branch_name,
                 coupon_id::text AS coupon_id, payment_date::text AS payment_date,
                 amount_minor::text AS amount_minor, late_fee_minor::text AS late_fee_minor, currency,
                 mode, txn_id, received_by, status, remark, created_at`,
      [libraryId, paymentId, branchId ?? null],
    )) as AdminPaymentDbRow[];
    if (!rows[0]) {
      const existing = (await manager.query(
        `SELECT status::text AS status FROM public.admin_payments
         WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, paymentId, branchId ?? null],
      )) as Array<{ status: string }>;
      if (existing[0]) {
        throw new AdminFinancePaymentsConflictException();
      }
      return null;
    }

    const rev = rows[0];
    await manager.query(
      `UPDATE public.admin_members
       SET total_paid_minor = GREATEST(0, total_paid_minor - $3::bigint),
           due_fee_minor = due_fee_minor + $3::bigint,
           fee_status = 'DUE',
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, rev.member_id, String(rev.amount_minor)],
    );

    const totalMinor = BigInt(rev.amount_minor) + BigInt(rev.late_fee_minor ?? '0');
    if (totalMinor > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, totalMinor.toString(), rev.currency, randomUUID()],
      );
    }

    return this.mapper.toDomain(rev);
  }
}
