// RESPONSIBILITY: Transactional write SQL repository for new admission with locks, revision+1, audit, and outbox.
// FLOW: ManagerMembersNewAdmissionService -> ManagerMembersNewAdmissionRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { resolvePlanShiftPriceMinor, validateAndNormalizeAdmissionAmounts } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-bill-guard.helper.js';

import { MANAGER_NEW_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { ManagerMembersNewAdmissionMapper } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission.mapper.js';
import {
  insertAdmissionFinancialsAndEnquiry,
  recordAdmissionAuditAndOutbox,
  toAdmUuidOrNull,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-audit.helper.js';
import { ManagerMembersNewAdmissionRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-base.repository.js';
import { SQL_CHECK_ENQUIRY, SQL_CHECK_SHIFT, SQL_INSERT_SEAT_HISTORY, SQL_OCCUPY_LOCKER, SQL_OCCUPY_SEAT, SQL_QUERY_1, SQL_QUERY_2, SQL_QUERY_3 } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.js';
import { addUtcDaysIso, normalizeAdmPaymentMode } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNewAdmissionMemberDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { CreateManagerNewAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import type {
  InsertedMemberRow,
  LockerLookupRow,
  PlanLookupRow,
  SeatLookupRow,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-rows.types.js';
import type {
  AdmissionOutboxEventItem,
  ManagerAdmissionActorContext,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

/** [Scope: TENANT_DB] manager-members-new-admission.repository implementation. */
@Injectable()
export class ManagerMembersNewAdmissionRepository extends ManagerMembersNewAdmissionRepositoryBase {
  private async lockAndValidateAdmission(manager: EntityManager, libraryId: string, dto: CreateManagerNewAdmissionDto) {
    if (!(await this.branchBelongsToLibrary(manager, libraryId, dto.branchId))) {
      throw new ManagerNewAdmissionNotFoundException('Branch not found');
    }
    const phoneDigits = String(dto.phone ?? '').replace(/\D/g, '').slice(-10);
    if (phoneDigits.length >= 7) {
      const banRows = (await manager.query(
        `SELECT id::text AS id FROM public.admin_blacklist_entries
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status::text = 'BLACKLISTED'
            AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
            AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
            AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3
          LIMIT 1`,
        [libraryId, dto.branchId, phoneDigits],
      )) as Array<{ id: string }>;
      if (banRows[0]) throw new ManagerNewAdmissionConflictException('Applicant is currently blacklisted and cannot be admitted');
    }
    const planRows = (await manager.query(
      `SELECT id, price_minor::text, duration_days, currency, shift_rates_minor FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND status = 'ACTIVE'::public.admin_membership_plans_status_enum AND deleted_at IS NULL
          AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($3::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $3::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
        LIMIT 1`,
      [libraryId, dto.planId, dto.branchId],
    )) as PlanLookupRow[];
    const plan = planRows[0];
    if (!plan) throw new ManagerNewAdmissionNotFoundException('Active membership plan not found');
    const shiftRows = (await manager.query(SQL_CHECK_SHIFT, [libraryId, dto.branchId, dto.shiftId])) as Array<{ id: string; name?: string }>;
    if (!shiftRows[0]) throw new ManagerNewAdmissionNotFoundException('Active shift not found in branch');
    const seatRows = (await manager.query(SQL_QUERY_1, [libraryId, dto.branchId, dto.seatId])) as SeatLookupRow[];
    const seat = seatRows[0];
    if (!seat) throw new ManagerNewAdmissionNotFoundException('Seat not found in branch');
    if (seat.status !== 'FREE') throw new ManagerNewAdmissionConflictException('Selected seat is already occupied or unavailable');
    if (dto.lockerId) {
      const lockerRows = (await manager.query(SQL_QUERY_2, [libraryId, dto.branchId, dto.lockerId])) as LockerLookupRow[];
      if (!lockerRows[0]) throw new ManagerNewAdmissionNotFoundException('Locker not found in branch');
      if (lockerRows[0].status !== 'FREE') throw new ManagerNewAdmissionConflictException('Selected locker is already allotted or unavailable');
    }
    if (dto.enquiryId) {
      const enqRows = (await manager.query(SQL_CHECK_ENQUIRY, [libraryId, dto.enquiryId])) as Array<{ id: string; branch_id: string; status?: string }>;
      if (!enqRows[0]) throw new ManagerNewAdmissionNotFoundException('Enquiry not found');
      if (enqRows[0].branch_id !== dto.branchId) throw new ManagerNewAdmissionForbiddenException('Enquiry belongs to another branch');
      if (enqRows[0].status === 'CONVERTED') throw new ManagerNewAdmissionConflictException('Enquiry has already been converted to a member');
    }
    return { plan, seat, shiftName: shiftRows[0].name ?? null };
  }

  async admitMember(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerNewAdmissionDto,
    admissionGroupId?: string,
    actor: ManagerAdmissionActorContext = {},
    businessDate?: string,
  ): Promise<ManagerNewAdmissionMemberDomain> {
    if (actor.actorBranchId && dto.branchId !== actor.actorBranchId) {
      throw new ManagerNewAdmissionForbiddenException('Cross-branch access denied');
    }
    const paymentMode = normalizeAdmPaymentMode(dto.paymentMode);
    const { plan, seat, shiftName } = await this.lockAndValidateAdmission(manager, libraryId, dto);
    const joinDate = businessDate ?? (await this.resolveTenantBusinessDate(manager, libraryId));
    const durationDays = plan.duration_days || 30;
    const expiryDate = addUtcDaysIso(joinDate, durationDays);
    const effectivePlanPriceMinor = resolvePlanShiftPriceMinor(plan.price_minor, plan.shift_rates_minor, shiftName);
    const { paidBig, dueBig, discountBig, depositBig, grossBig } = validateAndNormalizeAdmissionAmounts({
      amountPaidMinor: dto.amountPaidMinor, dueFeeMinor: dto.dueFeeMinor,
      discountMinor: dto.discountMinor, securityDepositMinor: dto.securityDepositMinor,
      planPriceMinor: effectivePlanPriceMinor, hasCoupon: Boolean(dto.couponId || dto.couponCode?.trim()),
    });
    const feeStatus = dueBig > 0n ? 'DUE' : 'PAID';
    const currency = plan.currency || 'INR';
    const actorUuid = toAdmUuidOrNull(actor.actorId);
    const memberCode = `SM-${randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
    const memberId = randomUUID();

    let resolvedReferrerId: string | null = dto.referredByMemberId ?? null;
    if (resolvedReferrerId) {
      const chk = (await manager.query(
        `SELECT id FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, dto.branchId, resolvedReferrerId],
      )) as Array<{ id: string }>;
      if (!chk[0]) throw new ManagerNewAdmissionNotFoundException('Referrer member not found in branch');
    } else if (dto.referredBy?.trim()) {
      const refRows = (await manager.query(
        `SELECT id FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
            AND (LOWER(member_code) = LOWER($3) OR phone = $3 OR LOWER(name) = LOWER($3)) LIMIT 1`,
        [libraryId, dto.branchId, dto.referredBy.trim()],
      )) as Array<{ id: string }>;
      resolvedReferrerId = refRows[0]?.id ?? null;
    }

    const outboxEvents: AdmissionOutboxEventItem[] = [];
    let appliedCouponId: string | null = null;
    if (dto.couponId || dto.couponCode?.trim()) {
      let codeToValidate = dto.couponCode?.trim() ?? '';
      if (!codeToValidate && dto.couponId) {
        const cRows = (await manager.query(
          `SELECT code FROM public.admin_coupons WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
          [libraryId, dto.couponId],
        )) as Array<{ code: string }>;
        if (!cRows[0]) throw new ManagerNewAdmissionNotFoundException('Selected coupon was not found');
        codeToValidate = cRows[0].code;
      }
      const validated = await this.validateCoupon(
        manager, libraryId, { code: codeToValidate, branchId: dto.branchId, amountMinor: Number(grossBig) }, true, joinDate,
      );
      appliedCouponId = validated.couponId;
      await manager.query(
        `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, validated.couponId],
      );
      outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.COUPON_UPDATED, aggregateId: validated.couponId, payload: { couponId: validated.couponId, branchId: dto.branchId } });
    }

    const rawInserted: unknown = await manager.query(SQL_QUERY_3, [
      memberId, libraryId, dto.branchId, memberCode, dto.fullName.trim(),
      dto.email?.trim().toLowerCase() || `${memberCode.toLowerCase()}@member.local`, dto.phone.trim(),
      dto.planId, dto.shiftId, dto.seatId, dto.lockerId ?? null, feeStatus, joinDate, expiryDate,
      paidBig.toString(), dueBig.toString(), currency, dto.category?.trim() || null,
      dto.department?.trim() || null, dto.address?.trim() || null, dto.dob || null, dto.gender?.trim() || null,
      dto.parentPhone?.trim() || null, dto.parentEmail?.trim().toLowerCase() || null,
      resolvedReferrerId, admissionGroupId ?? null, JSON.stringify(dto.documents ?? []), dto.enquiryId ?? null,
    ]);
    const insertedRows = (Array.isArray(rawInserted) && Array.isArray(rawInserted[0]) ? rawInserted[0] : Array.isArray(rawInserted) ? rawInserted : []) as InsertedMemberRow[];

    await manager.query(SQL_OCCUPY_SEAT, [libraryId, dto.branchId, dto.seatId]);
    outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.MEMBER_CREATED, aggregateId: memberId, payload: { memberId, branchId: dto.branchId, seatId: dto.seatId, shiftId: dto.shiftId } });
    outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.SEAT_ALLOCATED, aggregateId: dto.seatId, payload: { seatId: dto.seatId, memberId, branchId: dto.branchId, shiftId: dto.shiftId } });
    await manager.query(SQL_INSERT_SEAT_HISTORY, [randomUUID(), libraryId, dto.branchId, dto.seatId, memberId, dto.shiftId, dto.lockerId ?? null, joinDate, durationDays]);
    if (dto.lockerId) {
      await manager.query(SQL_OCCUPY_LOCKER, [libraryId, dto.branchId, dto.lockerId, memberId, joinDate, expiryDate, actorUuid]);
      outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.LOCKER_UPDATED, aggregateId: dto.lockerId, payload: { lockerId: dto.lockerId, memberId, branchId: dto.branchId, status: 'OCCUPIED' } });
    }
    const { receiptNumber } = await insertAdmissionFinancialsAndEnquiry(manager, {
      libraryId, branchId: dto.branchId, memberId, planId: dto.planId, shiftId: dto.shiftId,
      seatCode: seat.seat_code ?? null, joinDate, expiryDate, amountPaidMinor: paidBig, dueMinor: dueBig,
      discountMinor: discountBig, securityDepositMinor: depositBig, currency, paymentMode, appliedCouponId,
      promiseDueDate: dto.promiseDueDate, promiseRemarks: dto.promiseRemarks ?? null, enquiryId: dto.enquiryId, actorId: actorUuid, outboxEvents,
    });
    await recordAdmissionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, detail: 'New member admitted',
      newValue: { branchId: dto.branchId, planId: dto.planId, seatId: dto.seatId, lockerId: dto.lockerId ?? null, amountPaidMinor: paidBig.toString(), dueMinor: dueBig.toString(), receiptNumber, businessDate: joinDate },
      outboxEvents,
    });
    return ManagerMembersNewAdmissionMapper.toMemberDomain(insertedRows[0]);
  }
}
