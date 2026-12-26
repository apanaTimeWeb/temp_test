// RESPONSIBILITY: Transactional group admission write repository with locks, BigInt split, audit, and outbox.
// FLOW: ManagerMembersGroupAdmissionService -> ManagerMembersGroupAdmissionRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_GROUP_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionForbiddenException,
  ManagerGroupAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import {
  recordGroupAdmissionAuditAndOutbox,
  toGrpUuidOrNull,
  type GroupOutboxEventItem,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-audit.helper.js';
import { ManagerMembersGroupAdmissionRepositoryMid } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-mid.repository.js';
import { assertGroupApplicantsNotBlacklisted } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.helper.js';
import {
  SQL_CHECK_SHIFTS,
  SQL_INSERT_SEAT_HISTORY,
  SQL_LOCK_LOCKERS,
  SQL_OCCUPY_LOCKER,
  SQL_OCCUPY_SEAT,
  SQL_QUERY_3,
  SQL_QUERY_4,
  SQL_QUERY_5,
  SQL_QUERY_6,
  SQL_QUERY_7,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';
import {
  addUtcDaysIso,
  splitAmountMinorBigInt,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type {
  ManagerGroupActorContext,
  ManagerGroupCreateInput,
  ManagerGroupSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

/** [Scope: TENANT_DB] manager-members-group-admission.repository implementation. */
@Injectable()
export class ManagerMembersGroupAdmissionRepository extends ManagerMembersGroupAdmissionRepositoryMid {
  private async lockAndValidateResources(
    manager: EntityManager,
    libraryId: string,
    input: ManagerGroupCreateInput,
  ): Promise<{ durationDays: number; currency: string }> {
    if (!(await this.branchBelongsToLibrary(manager, libraryId, input.branchId))) {
      throw new ManagerGroupAdmissionNotFoundException('Branch not found');
    }
    await assertGroupApplicantsNotBlacklisted(manager, libraryId, input.branchId, input.members);
    const planRows = (await manager.query(
      `SELECT id, duration_days, currency FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND status = 'ACTIVE'::public.admin_membership_plans_status_enum AND deleted_at IS NULL
          AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($3::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $3::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
        LIMIT 1`,
      [libraryId, input.planId, input.branchId],
    )) as Array<{ id: string; duration_days: number; currency: string }>;
    const plan = planRows[0];
    if (!plan) throw new ManagerGroupAdmissionNotFoundException('Active membership plan not found');

    const seatIds = input.members.map((m) => m.seatId);
    if (new Set(seatIds).size !== seatIds.length) {
      throw new ManagerGroupAdmissionConflictException('Duplicate seatIds in group admission payload');
    }
    const phones = input.members.map((m) => m.phone);
    if (new Set(phones).size !== phones.length) {
      throw new ManagerGroupAdmissionConflictException('Duplicate member phones in group admission payload');
    }
    const seatRows = (await manager.query(SQL_QUERY_3, [libraryId, input.branchId, seatIds])) as Array<{ id: string; status: string }>;
    if (seatRows.length !== seatIds.length) {
      throw new ManagerGroupAdmissionNotFoundException('One or more selected seats do not exist in this branch');
    }
    const busySeat = seatRows.find((s) => s.status !== 'FREE');
    if (busySeat) throw new ManagerGroupAdmissionConflictException(`Seat ${busySeat.id} is not available`);

    const uniqueShiftIds = Array.from(new Set(input.members.map((m) => m.shiftId)));
    const shiftRows = (await manager.query(SQL_CHECK_SHIFTS, [libraryId, input.branchId, uniqueShiftIds])) as Array<{ id: string }>;
    if (shiftRows.length !== uniqueShiftIds.length) {
      throw new ManagerGroupAdmissionNotFoundException('One or more selected shifts are missing or inactive in this branch');
    }

    const lockerIds = input.members.map((m) => m.lockerId).filter((id): id is string => Boolean(id));
    if (new Set(lockerIds).size !== lockerIds.length) {
      throw new ManagerGroupAdmissionConflictException('Duplicate lockerIds in group admission payload');
    }
    if (lockerIds.length > 0) {
      const lockerRows = (await manager.query(SQL_LOCK_LOCKERS, [libraryId, input.branchId, lockerIds])) as Array<{ id: string; status: string }>;
      if (lockerRows.length !== lockerIds.length) {
        throw new ManagerGroupAdmissionNotFoundException('One or more selected lockers do not exist in this branch');
      }
      const busyLocker = lockerRows.find((l) => l.status !== 'FREE');
      if (busyLocker) throw new ManagerGroupAdmissionConflictException(`Locker ${busyLocker.id} is not available`);
    }
    return { durationDays: plan.duration_days || 30, currency: plan.currency || 'INR' };
  }

  async createGroupAdmission(
    manager: EntityManager,
    libraryId: string,
    input: ManagerGroupCreateInput,
    actor: ManagerGroupActorContext = {},
  ): Promise<ManagerGroupAdmissionDomain> {
    if (actor.actorBranchId && input.branchId !== actor.actorBranchId) {
      throw new ManagerGroupAdmissionForbiddenException('Cross-branch access denied');
    }
    const { durationDays, currency } = await this.lockAndValidateResources(manager, libraryId, input);
    const groupId = randomUUID();
    const joinDate = input.businessDate;
    const expiryDate = addUtcDaysIso(joinDate, durationDays);
    const actorUuid = toGrpUuidOrNull(actor.actorId);

    const rawInserted: unknown = await manager.query(SQL_QUERY_4, [
      groupId, libraryId, input.branchId, input.groupName, input.organizationName, input.coordinatorName,
      input.coordinatorPhone, input.planId, input.members.length, String(input.discountMinor), String(input.amountPaidMinor), currency,
    ]);
    const insertedGroupRows = (Array.isArray(rawInserted) && Array.isArray(rawInserted[0]) ? rawInserted[0] : Array.isArray(rawInserted) ? rawInserted : []) as ManagerGroupSqlRow[];

    const shares = splitAmountMinorBigInt(input.amountPaidMinor, input.members.length);
    const enrolledMembers: ManagerGroupAdmissionMemberSummary[] = [];
    const outboxEvents: GroupOutboxEventItem[] = [];

    for (let idx = 0; idx < input.members.length; idx += 1) {
      const item = input.members[idx];
      const memberPaid = shares[idx].toString();
      const memberId = randomUUID();
      const memberCode = `SM-${randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
      const memberEmail = item.email ?? `${memberCode.toLowerCase()}@member.local`;

      await manager.query(SQL_QUERY_5, [
        memberId, libraryId, input.branchId, memberCode, item.fullName, memberEmail, item.phone,
        input.planId, item.shiftId, item.seatId, item.lockerId ?? null, joinDate, expiryDate, memberPaid, currency, groupId,
      ]);
      await manager.query(SQL_OCCUPY_SEAT, [libraryId, input.branchId, item.seatId]);
      outboxEvents.push({
        eventType: MANAGER_GROUP_ADMISSION_EVENTS.MEMBER_CREATED, aggregateId: memberId,
        payload: { memberId, groupId, branchId: input.branchId, seatId: item.seatId, shiftId: item.shiftId },
      });
      outboxEvents.push({
        eventType: MANAGER_GROUP_ADMISSION_EVENTS.SEAT_ALLOCATED, aggregateId: item.seatId,
        payload: { seatId: item.seatId, memberId, groupId, branchId: input.branchId, shiftId: item.shiftId },
      });
      if (item.lockerId) {
        await manager.query(SQL_OCCUPY_LOCKER, [libraryId, input.branchId, item.lockerId, memberId, joinDate, expiryDate, actorUuid]);
        outboxEvents.push({
          eventType: MANAGER_GROUP_ADMISSION_EVENTS.LOCKER_UPDATED, aggregateId: item.lockerId,
          payload: { lockerId: item.lockerId, memberId, groupId, branchId: input.branchId, status: 'OCCUPIED' },
        });
      }
      await manager.query(SQL_INSERT_SEAT_HISTORY, [
        randomUUID(), libraryId, input.branchId, item.seatId, memberId, item.shiftId, item.lockerId ?? null, joinDate, durationDays,
      ]);
      await manager.query(SQL_QUERY_6, [
        randomUUID(), libraryId, input.branchId, memberId, input.planId, item.shiftId, joinDate, expiryDate, memberPaid, currency,
      ]);
      enrolledMembers.push({ id: memberId, smartId: memberCode, name: item.fullName, phone: item.phone, seatId: item.seatId, shiftId: item.shiftId, status: 'ACTIVE' });
    }

    const paymentId = randomUUID();
    const receiptNumber = `RCP-GRP-${joinDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    await manager.query(SQL_QUERY_7, [
      paymentId, libraryId, input.branchId, receiptNumber, enrolledMembers[0].id, joinDate,
      String(input.amountPaidMinor), currency, input.paymentMode, actorUuid ?? 'Manager', `Group admission: ${input.groupName}`.slice(0, 255),
    ]);
    if (BigInt(input.amountPaidMinor) > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $8::uuid, 'GROUP_ADMISSION', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
                ($7::uuid, $2::uuid, $8::uuid, 'GROUP_ADMISSION', $9::uuid, $10::date, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $5::bigint, $6)`,
        [randomUUID(), libraryId, randomUUID(), ({ UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT' } as Record<string, string>)[String(input.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS', String(input.amountPaidMinor), currency, randomUUID(), input.branchId, paymentId, joinDate],
      );
    }
    outboxEvents.push({
      eventType: MANAGER_GROUP_ADMISSION_EVENTS.PAYMENT_CREATED, aggregateId: paymentId,
      payload: { paymentId, groupId, branchId: input.branchId, receiptNumber, amountMinor: String(input.amountPaidMinor), currency, mode: input.paymentMode },
    });

    await recordGroupAdmissionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: groupId, detail: `Group admission created (${String(enrolledMembers.length)} members)`,
      newValue: { branchId: input.branchId, planId: input.planId, memberCount: enrolledMembers.length, discountMinor: input.discountMinor, totalFeeMinor: input.amountPaidMinor, currency, paymentMode: input.paymentMode, receiptNumber, businessDate: joinDate },
      outboxEvents,
    });
    return this.mapGroup(insertedGroupRows[0], enrolledMembers);
  }
}
