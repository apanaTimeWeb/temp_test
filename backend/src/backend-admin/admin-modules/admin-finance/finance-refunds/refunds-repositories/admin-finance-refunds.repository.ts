// RESPONSIBILITY: Repository for TENANT_DB admin_refunds (Rule 7).
// FLOW: AdminFinanceRefundsService -> AdminFinanceRefundsRepository -> PostgreSQL (admin_refunds, ledger_entries)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminFinanceRefundsConflictException } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-exceptions/admin-finance-refunds.exceptions.js';
import {
  AdminFinanceRefundsMapper,
  type AdminRefundDbRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';

@Injectable()
export class AdminFinanceRefundsRepository {
  constructor(private readonly mapper: AdminFinanceRefundsMapper) {}

  /**
   * [Scope: TENANT_DB] Lists refunds for tenant/branch with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminFinanceRefundDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (reason ILIKE $${idx} OR COALESCE(payment_method, '') ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_refunds${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, member_id::text AS member_id,
              payment_id::text AS payment_id, security_deposit_id::text AS security_deposit_id,
              exit_date::text AS exit_date, deposit_held_minor::text AS deposit_held_minor,
              deduction_amount_minor::text AS deduction_amount_minor, refund_amount_minor::text AS refund_amount_minor,
              currency, reason, payment_method, rejection_reason, processed_date::text AS processed_date,
              status, processed_by, created_at
       FROM public.admin_refunds${whereSql}
       ORDER BY created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminRefundDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Creates a refund request.
   */
  async createRefund(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      memberId: string;
      paymentId: string | null;
      securityDepositId: string | null;
      exitDate: string | null;
      depositHeldMinor: number;
      deductionAmountMinor: number;
      refundAmountMinor: number;
      currency: string;
      reason: string;
      paymentMethod: string | null;
    },
  ): Promise<AdminFinanceRefundDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_refunds
        (id, library_id, branch_id, member_id, payment_id, security_deposit_id, exit_date, deposit_held_minor,
         deduction_amount_minor, refund_amount_minor, currency, reason, payment_method, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::bigint,
               $9::bigint, $10::bigint, $11, $12, $13, 'PENDING', 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, member_id::text AS member_id,
                 payment_id::text AS payment_id, security_deposit_id::text AS security_deposit_id,
                 exit_date::text AS exit_date, deposit_held_minor::text AS deposit_held_minor,
                 deduction_amount_minor::text AS deduction_amount_minor, refund_amount_minor::text AS refund_amount_minor,
                 currency, reason, payment_method, rejection_reason, processed_date::text AS processed_date,
                 status, processed_by, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        input.memberId,
        input.paymentId,
        input.securityDepositId,
        input.exitDate,
        String(input.depositHeldMinor),
        String(input.deductionAmountMinor),
        String(input.refundAmountMinor),
        input.currency,
        input.reason,
        input.paymentMethod,
      ],
    )) as AdminRefundDbRow[];
    if (!rows[0]) throw new InternalServerErrorException('REFUND_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates refund workflow status.
   */
  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    refundId: string,
    input: { status: string; processedBy: string | null; rejectionReason: string | null },
    branchId?: string,
  ): Promise<AdminFinanceRefundDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_refunds
       SET status = $3::text,
           processed_by = COALESCE($4, processed_by),
           rejection_reason = COALESCE($5, rejection_reason),
           processed_date = CASE WHEN $3::text IN ('PROCESSED', 'DISBURSED') THEN CURRENT_DATE ELSE processed_date END,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid
         AND id = $2::uuid
         AND ($6::uuid IS NULL OR branch_id = $6::uuid)
         AND status NOT IN ('PROCESSED', 'DISBURSED', 'REJECTED')
         AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, member_id::text AS member_id,
                 payment_id::text AS payment_id, security_deposit_id::text AS security_deposit_id,
                 exit_date::text AS exit_date, deposit_held_minor::text AS deposit_held_minor,
                 deduction_amount_minor::text AS deduction_amount_minor, refund_amount_minor::text AS refund_amount_minor,
                 currency, reason, payment_method, rejection_reason, processed_date::text AS processed_date,
                 status, processed_by, created_at`,
      [libraryId, refundId, input.status, input.processedBy, input.rejectionReason, branchId ?? null],
    )) as AdminRefundDbRow[];
    if (!rows[0]) {
      const existing = (await manager.query(
        `SELECT status FROM public.admin_refunds
         WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, refundId, branchId ?? null],
      )) as Array<{ status: string }>;
      if (existing[0]) {
        throw new AdminFinanceRefundsConflictException('Refund has already been finalized and cannot be transitioned again');
      }
      return null;
    }
    const settled = rows[0];
    if ((input.status === 'PROCESSED' || input.status === 'DISBURSED') && BigInt(settled.refund_amount_minor) > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'MEMBER_REFUND_EXPENSE', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, String(settled.refund_amount_minor), settled.currency, randomUUID()],
      );
    }
    return this.mapper.toDomain(settled);
  }
}
