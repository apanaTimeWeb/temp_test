// RESPONSIBILITY: Transactional SQL repository for manager fee collection, student lookup, and plan details.
// FLOW: ManagerFinanceCollectFeeService -> ManagerFinanceCollectFeeRepository -> PostgreSQL (admin_members, admin_membership_plans, admin_payments, manager_member_subscriptions)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerFinanceCollectFeeNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeReceiptDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  CreateManagerCollectFeeDto,
  ManagerCollectFeeLookupQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-dto/manager-finance-collect-fee.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-collect-fee.repository implementation.
 */
@Injectable()
export class ManagerFinanceCollectFeeRepository {
  async lookupStudents(
    manager: EntityManager,
    libraryId: string,
    query: ManagerCollectFeeLookupQueryDto,
  ): Promise<ManagerCollectFeeLookupItemDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (query.q?.trim()) {
      params.push(`%${query.q.trim()}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.phone ILIKE $${params.length} OR m.member_code ILIKE $${params.length})`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        m.id, m.member_code AS "smartId", m.name, m.phone, m.branch_id AS "branchId",
        p.name AS "planName",
        COALESCE(s.name, 'General') AS "shiftName",
        COALESCE(st.seat_code, 'Unassigned') AS "seatNumber",
        m.expiry_date::text AS "validUpto",
        COALESCE(m.status, 'ACTIVE') AS "status",
        COALESCE(m.due_fee_minor, 0)::int AS "dueFeeMinor",
        COALESCE(m.total_paid_minor, 0)::int AS "totalPaidMinor",
        m.currency, m.fee_status AS "feeStatus"
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_shifts s ON s.id = m.shift_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_seats st ON st.id = m.seat_id AND st.library_id = m.library_id AND st.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.due_fee_minor DESC, m.name ASC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerCollectFeeLookupItemDomain[];

    return rows;
  }

  async getStudentPlan(
    manager: EntityManager,
    libraryId: string,
    studentId: string,
  ): Promise<ManagerCollectFeeStudentPlanDomain> {
    const rows = (await manager.query(
      `SELECT
        m.id AS "studentId", m.member_code AS "smartId", m.name,
        m.plan_id AS "planId", p.name AS "planName",
        COALESCE(p.price_minor, 0)::int AS "planPriceMinor",
        COALESCE(m.due_fee_minor, 0)::int AS "dueFeeMinor",
        m.currency, m.expiry_date::text AS "expiryDate"
       FROM public.admin_members m
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL`,
      [libraryId, studentId],
    )) as ManagerCollectFeeStudentPlanDomain[];

    if (!rows[0]) throw new ManagerFinanceCollectFeeNotFoundException('Member not found');
    return rows[0];
  }

  async collectFee(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerCollectFeeDto,
  ): Promise<ManagerCollectFeeReceiptDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, due_fee_minor::text, currency
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, dto.memberId],
    )) as Array<{ id: string; branch_id: string; due_fee_minor: string; currency: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerFinanceCollectFeeNotFoundException('Member not found');

    const paymentId = randomUUID();
    const receiptNumber = `RCP-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;
    const paymentDate = new Date().toISOString().slice(0, 10);
    const lateFeeMinor = dto.lateFeeMinor ?? 0;
    const currency = member.currency || 'INR';

    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, coupon_id,
        payment_date, amount_minor, late_fee_minor, currency, mode, txn_id, received_by, status, remark
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid,
        $7::date, $8::bigint, $9::bigint, $10, $11, $12, $13, 'PAID', $14
      )`,
      [
        paymentId,
        libraryId,
        member.branch_id,
        receiptNumber,
        member.id,
        dto.couponId ?? null,
        paymentDate,
        dto.amountMinor,
        lateFeeMinor,
        currency,
        dto.mode,
        dto.txnId?.trim() ?? null,
        dto.receivedBy?.trim() ?? 'Manager',
        dto.remark?.trim() ?? 'Fee collection',
      ],
    );

    const parsedDue = Number(member.due_fee_minor ?? 0);
    const currentDue = Number.isFinite(parsedDue) ? parsedDue : 0;
    const remainingDue = Math.max(0, currentDue - dto.amountMinor);
    const feeStatus = remainingDue === 0 ? 'PAID' : 'DUE';

    await manager.query(
      `UPDATE public.admin_members
          SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint,
              due_fee_minor = $4::bigint,
              fee_status = $5,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id, dto.amountMinor + lateFeeMinor, remainingDue, feeStatus],
    );

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET paid_amount_minor = paid_amount_minor + $3::bigint,
              due_amount_minor = GREATEST(0, due_amount_minor - $3::bigint),
              updated_at = NOW()
        WHERE library_id = $1::uuid
          AND id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL
             ORDER BY created_at DESC LIMIT 1
          )`,
      [libraryId, member.id, dto.amountMinor],
    );

    return {
      paymentId,
      receiptNumber,
      memberId: member.id,
      amountMinor: dto.amountMinor,
      lateFeeMinor,
      currency,
      mode: dto.mode,
      paymentDate,
      remainingDueMinor: remainingDue,
      feeStatus,
    };
  }
}
