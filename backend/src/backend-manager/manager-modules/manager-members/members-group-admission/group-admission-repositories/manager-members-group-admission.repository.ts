// RESPONSIBILITY: Transactional SQL repository for group admissions (manager_admission_groups + linked admin_members, seats, subscriptions, payments).
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type { CreateManagerGroupAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';
import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';

interface GroupRow {
  id: string;
  branch_id: string;
  group_name: string;
  organization_name: string | null;
  coordinator_name: string;
  coordinator_phone: string;
  plan_id: string;
  member_count: number;
  discount_minor: string;
  total_fee_minor: string;
  currency: string;
  status: string;
}

@Injectable()
export class ManagerMembersGroupAdmissionRepository {
  private mapGroup(row: GroupRow, members?: ManagerGroupAdmissionMemberSummary[]): ManagerGroupAdmissionDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      groupName: row.group_name,
      organizationName: row.organization_name,
      coordinatorName: row.coordinator_name,
      coordinatorPhone: row.coordinator_phone,
      planId: row.plan_id,
      memberCount: row.member_count,
      discountMinor: Number(row.discount_minor),
      totalFeeMinor: Number(row.total_fee_minor),
      currency: row.currency,
      status: row.status,
      ...(members ? { members } : {}),
    };
  }

  async listGroups(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
  ): Promise<ManagerGroupAdmissionDomain[]> {
    const params: unknown[] = [gymId];
    const branchFilter = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    const rows = (await manager.query(
      `SELECT id, branch_id, group_name, organization_name, coordinator_name, coordinator_phone,
              plan_id, member_count, discount_minor::text, total_fee_minor::text, currency, status
         FROM public.manager_admission_groups
        WHERE gym_id = $1::uuid AND deleted_at IS NULL${branchFilter}
        ORDER BY created_at DESC`,
      params,
    )) as GroupRow[];

    return rows.map((r) => this.mapGroup(r));
  }

  async getGroupById(
    manager: EntityManager,
    gymId: string,
    groupId: string,
  ): Promise<ManagerGroupAdmissionDomain> {
    const rows = (await manager.query(
      `SELECT id, branch_id, group_name, organization_name, coordinator_name, coordinator_phone,
              plan_id, member_count, discount_minor::text, total_fee_minor::text, currency, status
         FROM public.manager_admission_groups
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, groupId],
    )) as GroupRow[];

    const group = rows[0];
    if (!group) throw new ManagerGroupAdmissionNotFoundException('Group admission batch not found');

    const members = (await manager.query(
      `SELECT id, member_code AS "smartId", name, phone, seat_id AS "seatId", shift_id AS "shiftId", status
         FROM public.admin_members
        WHERE gym_id = $1::uuid AND admission_group_id = $2::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC`,
      [gymId, groupId],
    )) as ManagerGroupAdmissionMemberSummary[];

    return this.mapGroup(group, members);
  }

  async createGroupAdmission(
    manager: EntityManager,
    gymId: string,
    dto: CreateManagerGroupAdmissionDto,
  ): Promise<ManagerGroupAdmissionDomain> {
    const planRows = (await manager.query(
      `SELECT id, price_minor::text, duration_days, currency
         FROM public.admin_membership_plans
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, dto.planId],
    )) as Array<{ id: string; price_minor: string; duration_days: number; currency: string }>;

    const plan = planRows[0];
    if (!plan) throw new ManagerGroupAdmissionNotFoundException('Membership plan not found');

    const seatIds = dto.members.map((m) => m.seatId);
    if (new Set(seatIds).size !== seatIds.length) {
      throw new ManagerGroupAdmissionConflictException('Duplicate seatIds in group admission payload');
    }

    const seatRows = (await manager.query(
      `SELECT id, status
         FROM public.admin_seats
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, dto.branchId, seatIds],
    )) as Array<{ id: string; status: string }>;

    if (seatRows.length !== seatIds.length) {
      throw new ManagerGroupAdmissionNotFoundException('One or more selected seats do not exist in this branch');
    }
    const unavailable = seatRows.find((s) => s.status !== 'AVAILABLE');
    if (unavailable) {
      throw new ManagerGroupAdmissionConflictException(`Seat ${unavailable.id} is not available`);
    }

    const groupId = randomUUID();
    const discountMinor = dto.discountMinor ?? 0;
    const currency = plan.currency || 'INR';
    const joinDate = new Date().toISOString().slice(0, 10);
    const expiryDt = new Date();
    expiryDt.setDate(expiryDt.getDate() + (plan.duration_days || 30));
    const expiryDate = expiryDt.toISOString().slice(0, 10);

    const insertedGroupRows = (await manager.query(
      `INSERT INTO public.manager_admission_groups (
        id, gym_id, branch_id, group_name, organization_name, coordinator_name,
        coordinator_phone, plan_id, member_count, discount_minor, total_fee_minor, currency, status
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6,
        $7, $8::uuid, $9, $10::bigint, $11::bigint, $12, 'COMPLETED'
      )
      RETURNING id, branch_id, group_name, organization_name, coordinator_name, coordinator_phone,
                plan_id, member_count, discount_minor::text, total_fee_minor::text, currency, status`,
      [
        groupId,
        gymId,
        dto.branchId,
        dto.groupName.trim(),
        dto.organizationName?.trim() || null,
        dto.coordinatorName.trim(),
        dto.coordinatorPhone.trim(),
        dto.planId,
        dto.members.length,
        discountMinor,
        dto.amountPaidMinor,
        currency,
      ],
    )) as GroupRow[];

    const perMemberPaid = Math.floor(dto.amountPaidMinor / dto.members.length);
    const enrolledMembers: ManagerGroupAdmissionMemberSummary[] = [];

    for (const item of dto.members) {
      const memberId = randomUUID();
      const memberCode = `SM-${Math.floor(100000 + Math.random() * 900000)}`;

      await manager.query(
        `INSERT INTO public.admin_members (
          id, gym_id, branch_id, member_code, name, email, phone,
          plan_id, shift_id, seat_id, locker_id, status, fee_status,
          join_date, expiry_date, total_paid_minor, due_fee_minor, currency, admission_group_id
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
          $8::uuid, $9::uuid, $10::uuid, $11::uuid, 'ACTIVE', 'PAID',
          $12::date, $13::date, $14::bigint, 0, $15, $16::uuid
        )`,
        [
          memberId,
          gymId,
          dto.branchId,
          memberCode,
          item.fullName.trim(),
          `${memberCode.toLowerCase()}@member.local`,
          item.phone.trim(),
          dto.planId,
          item.shiftId,
          item.seatId,
          item.lockerId ?? null,
          joinDate,
          expiryDate,
          perMemberPaid,
          currency,
          groupId,
        ],
      );

      await manager.query(
        `UPDATE public.admin_seats SET status = 'OCCUPIED', updated_at = NOW()
          WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [gymId, item.seatId],
      );

      await manager.query(
        `INSERT INTO public.manager_seat_allocation_history (
          id, gym_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, 'Group Admission', 'ACTIVE')`,
        [
          randomUUID(),
          gymId,
          dto.branchId,
          item.seatId,
          memberId,
          item.shiftId,
          item.lockerId ?? null,
          joinDate,
          plan.duration_days || 30,
        ],
      );

      await manager.query(
        `INSERT INTO public.manager_member_subscriptions (
          id, gym_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
          base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date, $9::bigint, 0, $9::bigint, $9::bigint, 0, $10, 'ACTIVE')`,
        [
          randomUUID(),
          gymId,
          dto.branchId,
          memberId,
          dto.planId,
          item.shiftId,
          joinDate,
          expiryDate,
          perMemberPaid,
          currency,
        ],
      );

      enrolledMembers.push({
        id: memberId,
        smartId: memberCode,
        name: item.fullName.trim(),
        phone: item.phone.trim(),
        seatId: item.seatId,
        shiftId: item.shiftId,
        status: 'ACTIVE',
      });
    }

    if (enrolledMembers.length > 0) {
      await manager.query(
        `INSERT INTO public.admin_payments (
          id, gym_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
          late_fee_minor, currency, mode, status, remark
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, $9, 'PAID', $10)`,
        [
          randomUUID(),
          gymId,
          dto.branchId,
          `RCP-GRP-${Date.now()}`,
          enrolledMembers[0].id,
          joinDate,
          dto.amountPaidMinor,
          currency,
          dto.paymentMode,
          `Group admission: ${dto.groupName.trim()}`,
        ],
      );
    }

    return this.mapGroup(insertedGroupRows[0], enrolledMembers);
  }
}
