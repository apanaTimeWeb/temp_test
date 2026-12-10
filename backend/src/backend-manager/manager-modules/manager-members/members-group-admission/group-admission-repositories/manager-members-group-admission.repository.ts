// RESPONSIBILITY: Transactional SQL repository for group admissions (manager_admission_groups + linked admin_members, seats, subscriptions, payments).
// FLOW: ManagerMembersGroupAdmissionService -> ManagerMembersGroupAdmissionRepository -> PostgreSQL (admin_membership_plans, admin_seats, manager_seat_allocation_history)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { buildSqlQuery1 } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.helper.js';
import { SQL_QUERY_1, SQL_QUERY_2, SQL_QUERY_3, SQL_QUERY_4, SQL_QUERY_5, SQL_QUERY_6, SQL_QUERY_7 } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';
import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { ManagerMembersGroupAdmissionRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-base.repository.js';
import { ManagerMembersGroupAdmissionRepositoryMid } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-mid.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type { CreateManagerGroupAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';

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

/**
 * [Scope: TENANT_DB] manager-members-group-admission.repository implementation.
 */
@Injectable()
export class ManagerMembersGroupAdmissionRepository extends ManagerMembersGroupAdmissionRepositoryMid {
  async createGroupAdmission(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerGroupAdmissionDto,
  ): Promise<ManagerGroupAdmissionDomain> {
    const planRows = (await manager.query(
      `SELECT id, price_minor::text, duration_days, currency
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.planId],
    )) as Array<{ id: string; price_minor: string; duration_days: number; currency: string }>;

    const plan = planRows[0];
    if (!plan) throw new ManagerGroupAdmissionNotFoundException('Membership plan not found');

    const seatIds = dto.members.map((m) => m.seatId);
    if (new Set(seatIds).size !== seatIds.length) {
      throw new ManagerGroupAdmissionConflictException('Duplicate seatIds in group admission payload');
    }

    const seatRows = (await manager.query(
      SQL_QUERY_3,
      [libraryId, dto.branchId, seatIds],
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
      SQL_QUERY_4,
      [
        groupId,
        libraryId,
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
        SQL_QUERY_5,
        [
          memberId,
          libraryId,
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
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, item.seatId],
      );

      await manager.query(
        `INSERT INTO public.manager_seat_allocation_history (
          id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, 'Group Admission', 'ACTIVE')`,
        [
          randomUUID(),
          libraryId,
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
        SQL_QUERY_6,
        [
          randomUUID(),
          libraryId,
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
        SQL_QUERY_7,
        [
          randomUUID(),
          libraryId,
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
