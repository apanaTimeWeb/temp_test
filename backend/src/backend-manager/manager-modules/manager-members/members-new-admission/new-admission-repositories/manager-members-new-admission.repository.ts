// RESPONSIBILITY: Transactional SQL repository for manager new member admission, options lookup, and seat/locker/subscription/payment creation.
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type {
  ManagerNewAdmissionMemberDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { CreateManagerNewAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';

interface PlanLookupRow {
  id: string;
  price_minor: string;
  duration_days: number;
  currency: string;
}

interface SeatLookupRow {
  id: string;
  status: string;
}

interface LockerLookupRow {
  id: string;
  status: string;
}

interface InsertedMemberRow {
  id: string;
  member_code: string;
  name: string;
  phone: string;
  email: string | null;
  branch_id: string;
  shift_id: string | null;
  seat_id: string | null;
  locker_id: string | null;
  plan_id: string | null;
  status: string;
  fee_status: string;
  join_date: string;
  expiry_date: string | null;
  total_paid_minor: string;
  due_fee_minor: string;
  currency: string;
}

@Injectable()
export class ManagerMembersNewAdmissionRepository {
  async getAdmissionOptions(
    manager: EntityManager,
    gymId: string,
    branchId: string,
  ): Promise<ManagerNewAdmissionOptionsDomain> {
    const plans = (await manager.query(
      `SELECT id, price_minor::int AS "priceMinor", duration_days AS "durationDays", name
         FROM public.admin_membership_plans
        WHERE gym_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE'
        ORDER BY price_minor ASC`,
      [gymId],
    )) as Array<{ id: string; name: string; priceMinor: number; durationDays: number }>;

    const shifts = (await manager.query(
      `SELECT id, name, start_time AS "startTime", end_time AS "endTime", capacity
         FROM public.admin_shifts
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND active = true
        ORDER BY start_time ASC`,
      [gymId, branchId],
    )) as Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number }>;

    const availableSeats = (await manager.query(
      `SELECT id, seat_code AS "seatCode", zone_label AS "zoneLabel", shift_id AS "shiftId"
         FROM public.admin_seats
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'AVAILABLE'
        ORDER BY seat_code ASC`,
      [gymId, branchId],
    )) as Array<{ id: string; seatCode: string; zoneLabel: string | null; shiftId: string | null }>;

    const availableLockers = (await manager.query(
      `SELECT id, locker_code AS "lockerCode", key_number AS "keyNumber"
         FROM public.admin_lockers
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'AVAILABLE'
        ORDER BY locker_code ASC`,
      [gymId, branchId],
    )) as Array<{ id: string; lockerCode: string; keyNumber: string | null }>;

    return { plans, shifts, availableSeats, availableLockers };
  }

  async admitMember(
    manager: EntityManager,
    gymId: string,
    dto: CreateManagerNewAdmissionDto,
    admissionGroupId?: string,
  ): Promise<ManagerNewAdmissionMemberDomain> {
    const planRows = (await manager.query(
      `SELECT id, price_minor::text, duration_days, currency
         FROM public.admin_membership_plans
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, dto.planId],
    )) as PlanLookupRow[];

    const plan = planRows[0];
    if (!plan) throw new ManagerNewAdmissionNotFoundException('Membership plan not found');

    const seatRows = (await manager.query(
      `SELECT id, status
         FROM public.admin_seats
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, dto.branchId, dto.seatId],
    )) as SeatLookupRow[];

    const seat = seatRows[0];
    if (!seat) throw new ManagerNewAdmissionNotFoundException('Seat not found in branch');
    if (seat.status !== 'AVAILABLE') {
      throw new ManagerNewAdmissionConflictException('Selected seat is already occupied or unavailable');
    }

    if (dto.lockerId) {
      const lockerRows = (await manager.query(
        `SELECT id, status
           FROM public.admin_lockers
          WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
          FOR UPDATE`,
        [gymId, dto.branchId, dto.lockerId],
      )) as LockerLookupRow[];
      const locker = lockerRows[0];
      if (!locker) throw new ManagerNewAdmissionNotFoundException('Locker not found in branch');
      if (locker.status !== 'AVAILABLE') {
        throw new ManagerNewAdmissionConflictException('Selected locker is already allotted or unavailable');
      }
    }

    const dueMinor = dto.dueFeeMinor ?? 0;
    const feeStatus = dueMinor > 0 ? 'DUE' : 'PAID';
    const memberCode = `SM-${Math.floor(100000 + Math.random() * 900000)}`;
    const memberId = randomUUID();
    const joinDate = new Date().toISOString().slice(0, 10);
    const expiryDt = new Date();
    expiryDt.setDate(expiryDt.getDate() + (plan.duration_days || 30));
    const expiryDate = expiryDt.toISOString().slice(0, 10);

    const insertedRows = (await manager.query(
      `INSERT INTO public.admin_members (
        id, gym_id, branch_id, member_code, name, email, phone,
        plan_id, shift_id, seat_id, locker_id, status, fee_status,
        join_date, expiry_date, total_paid_minor, due_fee_minor, currency,
        category, department, address, dob, gender, parent_phone, parent_email,
        referred_by_member_id, admission_group_id, documents, enquiry_id
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
        $8::uuid, $9::uuid, $10::uuid, $11::uuid, 'ACTIVE', $12,
        $13::date, $14::date, $15::bigint, $16::bigint, $17,
        $18, $19, $20, $21::date, $22, $23, $24,
        $25::uuid, $26::uuid, $27::jsonb, $28::uuid
      )
      RETURNING id, member_code, name, phone, email, branch_id, shift_id, seat_id, locker_id,
                plan_id, status, fee_status, join_date::text, expiry_date::text,
                total_paid_minor::text, due_fee_minor::text, currency`,
      [
        memberId,
        gymId,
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
        dto.referredByMemberId ?? null,
        admissionGroupId ?? null,
        JSON.stringify(dto.documents ?? []),
        dto.enquiryId ?? null,
      ],
    )) as InsertedMemberRow[];

    await manager.query(
      `UPDATE public.admin_seats SET status = 'OCCUPIED', updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, dto.seatId],
    );

    await manager.query(
      `INSERT INTO public.manager_seat_allocation_history (
        id, gym_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, 'New Admission', 'ACTIVE')`,
      [
        randomUUID(),
        gymId,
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
          WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [gymId, dto.lockerId, memberId, joinDate],
      );
    }

    const totalMinor = dto.amountPaidMinor + dueMinor;
    await manager.query(
      `INSERT INTO public.manager_member_subscriptions (
        id, gym_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
        base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date, $9::bigint, 0, $9::bigint, $10::bigint, $11::bigint, $12, 'ACTIVE')`,
      [
        randomUUID(),
        gymId,
        dto.branchId,
        memberId,
        dto.planId,
        dto.shiftId,
        joinDate,
        expiryDate,
        totalMinor,
        dto.amountPaidMinor,
        dueMinor,
        plan.currency || 'INR',
      ],
    );

    await manager.query(
      `INSERT INTO public.admin_payments (
        id, gym_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, status, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, $9, 'PAID', 'New admission fee')`,
      [
        randomUUID(),
        gymId,
        dto.branchId,
        `RCP-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        memberId,
        joinDate,
        dto.amountPaidMinor,
        plan.currency || 'INR',
        dto.paymentMode,
      ],
    );

    if (dueMinor > 0 && dto.promiseDueDate) {
      await manager.query(
        `INSERT INTO public.manager_payment_promises (
          id, gym_id, branch_id, member_id, promised_amount_minor, currency, expected_date, status, notes
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::date, 'PENDING', $8)`,
        [
          randomUUID(),
          gymId,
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
          WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [gymId, dto.enquiryId, memberId],
      );
    }

    const m = insertedRows[0];
    return {
      id: m.id,
      smartId: m.member_code,
      name: m.name,
      phone: m.phone,
      email: m.email,
      branchId: m.branch_id,
      shiftId: m.shift_id,
      seatId: m.seat_id,
      lockerId: m.locker_id,
      planId: m.plan_id,
      status: m.status,
      feeStatus: m.fee_status,
      joinDate: m.join_date,
      expiryDate: m.expiry_date,
      totalPaidMinor: Number(m.total_paid_minor),
      dueFeeMinor: Number(m.due_fee_minor),
      currency: m.currency,
    };
  }
}
