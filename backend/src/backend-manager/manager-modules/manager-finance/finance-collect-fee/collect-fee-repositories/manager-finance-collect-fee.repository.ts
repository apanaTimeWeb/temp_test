// RESPONSIBILITY: Transactional SQL repository for manager fee collection, student lookup, and plan details.
// FLOW: ManagerFinanceCollectFeeService -> ManagerFinanceCollectFeeRepository -> PostgreSQL (admin_members, admin_membership_plans, admin_payments, manager_member_subscriptions)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeReceiptDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  CreateManagerCollectFeeDto,
  ManagerCollectFeeLookupQueryDto,
  ManagerCollectFeeValidateCouponQueryDto,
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

  async validateCoupon(
    manager: EntityManager,
    libraryId: string,
    query: ManagerCollectFeeValidateCouponQueryDto,
    forUpdate = false,
  ): Promise<ManagerCollectFeeCouponValidationDomain> {
    const cleanCode = query.code.trim();
    if (!cleanCode) {
      throw new ManagerFinanceCollectFeeValidationException('Coupon code is required');
    }

    let resolvedBranchId = query.branchId ?? null;
    if (!resolvedBranchId && query.memberId) {
      const mRows = (await manager.query(
        `SELECT branch_id::text AS branch_id
           FROM public.admin_members
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
          LIMIT 1`,
        [libraryId, query.memberId],
      )) as Array<{ branch_id: string | null }>;
      resolvedBranchId = mRows[0]?.branch_id ?? null;
    }

    let resolvedBranchName: string | null = null;
    if (resolvedBranchId) {
      const bRows = (await manager.query(
        `SELECT name
           FROM public.branches
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
          LIMIT 1`,
        [libraryId, resolvedBranchId],
      )) as Array<{ name: string | null }>;
      resolvedBranchName = bRows[0]?.name ?? null;
    }

    const lockClause = forUpdate ? 'FOR UPDATE' : '';
    const couponRows = (await manager.query(
      `SELECT id::text AS id, code, discount_type, discount_value, currency,
              used_count, max_uses, valid_until::text AS valid_until,
              branch_applicability, status,
              (valid_until < CURRENT_DATE) AS is_expired
         FROM public.admin_coupons
        WHERE library_id = $1::uuid
          AND UPPER(BTRIM(code)) = UPPER(BTRIM($2))
          AND deleted_at IS NULL
        LIMIT 1
        ${lockClause}`,
      [libraryId, cleanCode],
    )) as Array<{
      id: string;
      code: string;
      discount_type: 'FLAT' | 'PERCENT';
      discount_value: number;
      currency: string;
      used_count: number;
      max_uses: number;
      valid_until: string;
      branch_applicability: string | null;
      status: string;
      is_expired: boolean;
    }>;

    const coupon = couponRows[0];
    if (!coupon) {
      throw new ManagerFinanceCollectFeeNotFoundException(`Coupon "${cleanCode.toUpperCase()}" was not found`);
    }
    if (coupon.status !== 'ACTIVE') {
      throw new ManagerFinanceCollectFeeValidationException(`Coupon "${coupon.code}" is ${coupon.status.toLowerCase()}`);
    }
    if (coupon.is_expired) {
      throw new ManagerFinanceCollectFeeValidationException(`Coupon "${coupon.code}" expired on ${coupon.valid_until}`);
    }
    if (Number(coupon.used_count) >= Number(coupon.max_uses)) {
      throw new ManagerFinanceCollectFeeValidationException(`Coupon "${coupon.code}" has reached its maximum usage limit`);
    }

    const appRaw = (coupon.branch_applicability ?? '').trim().toLowerCase();
    const isGlobal = !appRaw || appRaw === 'all' || appRaw === 'all branches';
    if (!isGlobal && resolvedBranchName) {
      const branchLower = resolvedBranchName.trim().toLowerCase();
      const targets = appRaw.split(',').map((s) => s.trim()).filter(Boolean);
      if (!targets.includes(branchLower)) {
        throw new ManagerFinanceCollectFeeValidationException(
          `Coupon "${coupon.code}" is only valid for ${coupon.branch_applicability}`,
        );
      }
    }

    const discountType = coupon.discount_type === 'PERCENT' ? 'PERCENT' : 'FLAT';
    const discountValue = Number(coupon.discount_value);
    const amountMinor = Number(query.amountMinor ?? 0);
    const rawDiscountMinor =
      discountType === 'FLAT'
        ? discountValue * 100
        : Math.round((Math.max(0, amountMinor) * discountValue) / 100);
    const discountMinor = amountMinor > 0 ? Math.min(amountMinor, rawDiscountMinor) : rawDiscountMinor;

    return {
      couponId: coupon.id,
      code: coupon.code,
      discountType,
      discountValue,
      discountMinor,
      currency: coupon.currency || 'INR',
      branchApplicability: coupon.branch_applicability,
      validUntil: coupon.valid_until,
    };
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

    let validatedCoupon: ManagerCollectFeeCouponValidationDomain | null = null;
    if (dto.couponId || dto.couponCode?.trim()) {
      let codeToValidate = dto.couponCode?.trim() ?? '';
      if (!codeToValidate && dto.couponId) {
        const cRows = (await manager.query(
          `SELECT code FROM public.admin_coupons
            WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
            LIMIT 1 FOR UPDATE`,
          [libraryId, dto.couponId],
        )) as Array<{ code: string }>;
        if (!cRows[0]) {
          throw new ManagerFinanceCollectFeeNotFoundException('Selected coupon was not found');
        }
        codeToValidate = cRows[0].code;
      }
      validatedCoupon = await this.validateCoupon(
        manager,
        libraryId,
        {
          code: codeToValidate,
          memberId: member.id,
          branchId: member.branch_id,
          amountMinor: dto.amountMinor,
        },
        true,
      );
      await manager.query(
        `UPDATE public.admin_coupons
            SET used_count = used_count + 1,
                revision = revision + 1,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, validatedCoupon.couponId],
      );
    }

    const couponDiscountCreditMinor = validatedCoupon
      ? (validatedCoupon.discountType === 'FLAT'
          ? validatedCoupon.discountValue * 100
          : Math.round(((dto.amountMinor * 100) / Math.max(1, 100 - Math.min(99, validatedCoupon.discountValue))) - dto.amountMinor))
      : 0;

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
        validatedCoupon?.couponId ?? dto.couponId ?? null,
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
    const totalSettledMinor = dto.amountMinor + couponDiscountCreditMinor;
    const remainingDue = Math.max(0, currentDue - totalSettledMinor);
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
              discount_minor = discount_minor + $4::bigint,
              due_amount_minor = GREATEST(0, due_amount_minor - ($3::bigint + $4::bigint)),
              updated_at = NOW()
        WHERE library_id = $1::uuid
          AND id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL
             ORDER BY created_at DESC LIMIT 1
          )`,
      [libraryId, member.id, dto.amountMinor, couponDiscountCreditMinor],
    );

    return {
      paymentId,
      receiptNumber,
      memberId: member.id,
      amountMinor: dto.amountMinor,
      lateFeeMinor,
      ...(validatedCoupon ? { discountMinor: couponDiscountCreditMinor, couponCode: validatedCoupon.code } : {}),
      currency,
      mode: dto.mode,
      paymentDate,
      remainingDueMinor: remainingDue,
      feeStatus,
    };
  }
}
