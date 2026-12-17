// RESPONSIBILITY: Transactional SQL repository for manager new member admission, options lookup, and seat/locker/subscription/payment creation.
// FLOW: ManagerMembersNewAdmissionService -> ManagerMembersNewAdmissionRepository -> PostgreSQL (admin_membership_plans, admin_seats, manager_seat_allocation_history, admin_lockers, manager_payment_promises, admin_enquiries)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { SQL_QUERY_1, SQL_QUERY_2, SQL_QUERY_3, SQL_QUERY_4, SQL_QUERY_5 } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.js';
import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { ManagerMembersNewAdmissionRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNewAdmissionMemberDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { CreateManagerNewAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import type { PlanLookupRow, SeatLookupRow, LockerLookupRow, InsertedMemberRow } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-rows.types.js';

/**
 * [Scope: TENANT_DB] manager-members-new-admission.repository implementation.
 */
@Injectable()
export class ManagerMembersNewAdmissionRepository extends ManagerMembersNewAdmissionRepositoryBase {
  async admitMember(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerNewAdmissionDto,
    admissionGroupId?: string,
  ): Promise<ManagerNewAdmissionMemberDomain> {
    const planRows = (await manager.query(
      `SELECT id, price_minor::text, duration_days, currency
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.planId],
    )) as PlanLookupRow[];
    const plan = planRows[0];
    if (!plan) throw new ManagerNewAdmissionNotFoundException('Membership plan not found');
    const seatRows = (await manager.query(
      SQL_QUERY_1,
      [libraryId, dto.branchId, dto.seatId],
    )) as SeatLookupRow[];
    const seat = seatRows[0];
    if (!seat) throw new ManagerNewAdmissionNotFoundException('Seat not found in branch');
    if (seat.status !== 'FREE') {
      throw new ManagerNewAdmissionConflictException('Selected seat is already occupied or unavailable');
    }
    if (dto.lockerId) {
      const lockerRows = (await manager.query(
        SQL_QUERY_2,
        [libraryId, dto.branchId, dto.lockerId],
      )) as LockerLookupRow[];
      const locker = lockerRows[0];
      if (!locker) throw new ManagerNewAdmissionNotFoundException('Locker not found in branch');
      if (locker.status !== 'FREE') {
        throw new ManagerNewAdmissionConflictException('Selected locker is already allotted or unavailable');
      }
    }
    const dueMinor = dto.dueFeeMinor ?? 0;
    const feeStatus = dueMinor > 0 ? 'DUE' : 'PAID';
    const memberCode = `SM-${randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;
    const memberId = randomUUID();
    const joinDate = new Date().toISOString().slice(0, 10);
    const expiryDt = new Date();
    expiryDt.setUTCDate(expiryDt.getUTCDate() + (plan.duration_days || 30));
    const expiryDate = expiryDt.toISOString().slice(0, 10);
    let resolvedReferrerId: string | null = dto.referredByMemberId ?? null;
    if (!resolvedReferrerId && dto.referredBy?.trim()) {
      const refQuery = dto.referredBy.trim();
      const refRows = (await manager.query(
        `SELECT id
           FROM public.admin_members
          WHERE library_id = $1::uuid
            AND deleted_at IS NULL
            AND (LOWER(member_code) = LOWER($2) OR phone = $2 OR LOWER(name) = LOWER($2))
          LIMIT 1`,
        [libraryId, refQuery],
      )) as Array<{ id: string }>;
      resolvedReferrerId = refRows[0]?.id ?? null;
    }
    const insertedRows = (await manager.query(
      SQL_QUERY_3,
      [
        memberId,
        libraryId,
        dto.branchId,
        memberCode,
        dto.fullName.trim(),
        dto.email?.trim() || `${memberCode.toLowerCase()}@member.local`,
        dto.phone.trim(),
        dto.planId,
        dto.shiftId,
        dto.seatId,
        dto.lockerId ?? null,
        feeStatus,
        joinDate,
        expiryDate,
        dto.amountPaidMinor,
        dueMinor,
        plan.currency || 'INR',
        dto.category?.trim() || null,
        dto.department?.trim() || null,
        dto.address?.trim() || null,
        dto.dob || null,
        dto.gender?.trim() || null,
        dto.parentPhone?.trim() || null,
        dto.parentEmail?.trim() || null,
        resolvedReferrerId,
        admissionGroupId ?? null,
        JSON.stringify(dto.documents ?? []),
        dto.enquiryId ?? null,
      ],
    )) as InsertedMemberRow[];
    await manager.query(
      `UPDATE public.admin_seats SET status = 'OCCUPIED', updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.seatId],
    );
    await manager.query(
      `INSERT INTO public.manager_seat_allocation_history (
        id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, 'New Admission', 'ACTIVE')`,
      [
        randomUUID(),
        libraryId,
        dto.branchId,
        dto.seatId,
        memberId,
        dto.shiftId,
        dto.lockerId ?? null,
        joinDate,
        plan.duration_days || 30,
      ],
    );
    if (dto.lockerId) {
      await manager.query(
        `UPDATE public.admin_lockers
            SET status = 'OCCUPIED', allotted_member_id = $3::uuid, allotted_date = $4::date, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, dto.lockerId, memberId, joinDate],
      );
    }
    const totalMinor = dto.amountPaidMinor + dueMinor;
    const rawMode = dto.paymentMode.trim().toUpperCase();
    const normalizedMode = ['CASH', 'UPI', 'CARD', 'BANK'].includes(rawMode) ? rawMode : 'CASH';

    let appliedCouponId: string | null = null;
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
          throw new ManagerNewAdmissionNotFoundException('Selected coupon was not found');
        }
        codeToValidate = cRows[0].code;
      }
      const validated = await this.validateCoupon(
        manager,
        libraryId,
        { code: codeToValidate, branchId: dto.branchId, amountMinor: totalMinor + (dto.discountMinor ?? 0) },
        true,
      );
      appliedCouponId = validated.couponId;
      await manager.query(
        `UPDATE public.admin_coupons
            SET used_count = used_count + 1,
                revision = revision + 1,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, validated.couponId],
      );
    }

    const discountMinor = Math.max(0, dto.discountMinor ?? 0);
    const baseAmountMinor = totalMinor + discountMinor;
    await manager.query(
      SQL_QUERY_4,
      [
        randomUUID(),
        libraryId,
        dto.branchId,
        memberId,
        dto.planId,
        dto.shiftId,
        joinDate,
        expiryDate,
        baseAmountMinor,
        discountMinor,
        totalMinor,
        dto.amountPaidMinor,
        dueMinor,
        plan.currency || 'INR',
      ],
    );
    await manager.query(
      SQL_QUERY_5,
      [
        randomUUID(),
        libraryId,
        dto.branchId,
        `RCP-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`,
        memberId,
        appliedCouponId,
        joinDate,
        dto.amountPaidMinor,
        plan.currency || 'INR',
        normalizedMode,
      ],
    );
    if (dto.securityDepositMinor && dto.securityDepositMinor > 0) {
      await manager.query(
        `INSERT INTO public.admin_security_deposits (
          id, library_id, branch_id, member_id, deposit_amount_minor, deduction_amount_minor, currency, collected_by, collected_date, seat_code, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, 0, $6, 'Front Desk', $7::date, $8, 'HELD')`,
        [
          randomUUID(),
          libraryId,
          dto.branchId,
          memberId,
          dto.securityDepositMinor,
          plan.currency || 'INR',
          joinDate,
          seat.seat_code ?? null,
        ],
      );
    }
    if (dueMinor > 0 && dto.promiseDueDate) {
      await manager.query(
        `INSERT INTO public.manager_payment_promises (
          id, library_id, branch_id, member_id, promised_amount_minor, currency, expected_date, status, notes
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::date, 'PENDING', $8)`,
        [
          randomUUID(),
          libraryId,
          dto.branchId,
          memberId,
          dueMinor,
          plan.currency || 'INR',
          dto.promiseDueDate,
          dto.promiseRemarks ?? null,
        ],
      );
    }
    if (dto.enquiryId) {
      await manager.query(
        `UPDATE public.admin_enquiries
            SET status = 'CONVERTED', converted_member_id = $3::uuid, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, dto.enquiryId, memberId],
      );
    }
    const m = insertedRows[0];
    return {
      id: m.id, smartId: m.member_code, name: m.name, phone: m.phone, email: m.email,
      branchId: m.branch_id, shiftId: m.shift_id, seatId: m.seat_id, lockerId: m.locker_id,
      planId: m.plan_id, status: m.status, feeStatus: m.fee_status, joinDate: m.join_date,
      expiryDate: m.expiry_date, totalPaidMinor: Number(m.total_paid_minor),
      dueFeeMinor: Number(m.due_fee_minor), currency: m.currency,
    };
  }
}