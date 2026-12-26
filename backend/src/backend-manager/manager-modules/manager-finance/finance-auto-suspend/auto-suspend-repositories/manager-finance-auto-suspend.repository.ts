// RESPONSIBILITY: Parameterized SQL write repository for member suspension & reinstatement with locks, live PG enums, audit logs, and registered outbox events.
// FLOW: service -> ManagerFinanceAutoSuspendRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_AUTO_SUSPEND_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import {
  ManagerFinanceAutoSuspendForbiddenException,
  ManagerFinanceAutoSuspendNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';
import { recordAutoSuspendAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-audit.helper.js';
import { ManagerFinanceAutoSuspendReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceAutoSuspendItemDomain } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import type {
  ManagerAutoSuspendActorContext,
  ManagerAutoSuspendLockedMemberRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-types/manager-finance-auto-suspend.types.js';

/**
 * [Scope: TENANT_DB] manager-finance-auto-suspend write repository.
 */
@Injectable()
export class ManagerFinanceAutoSuspendRepository {
  constructor(private readonly readRepo: ManagerFinanceAutoSuspendReadRepository) {}

  private async lockOwnedMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    actor: ManagerAutoSuspendActorContext,
  ): Promise<ManagerAutoSuspendLockedMemberRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, seat_id, status::text AS status, fee_status::text AS fee_status,
              COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text,
              COALESCE(consecutive_absent_days, 0)::int AS consecutive_absent_days,
              revision
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId],
    )) as ManagerAutoSuspendLockedMemberRow[];

    const member = rows[0];
    if (!member) {
      throw new ManagerFinanceAutoSuspendNotFoundException('Member not found');
    }
    if (actor.actorBranchId && member.branch_id.toLowerCase() !== actor.actorBranchId.toLowerCase()) {
      throw new ManagerFinanceAutoSuspendForbiddenException('Cross-branch member action denied');
    }
    return member;
  }

  async suspendMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    businessDate: string,
    reason: string | undefined,
    actor: ManagerAutoSuspendActorContext,
  ): Promise<ManagerFinanceAutoSuspendItemDomain> {
    const member = await this.lockOwnedMember(manager, libraryId, memberId, actor);

    const ruleRows = (await manager.query(
      `SELECT release_seat_on_suspend FROM public.admin_auto_suspend_rules
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        ORDER BY enabled DESC, updated_at DESC, id DESC
        LIMIT 1`,
      [libraryId, member.branch_id],
    )) as Array<{ release_seat_on_suspend: boolean }>;
    const shouldReleaseSeat = Boolean(ruleRows[0]?.release_seat_on_suspend);

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'SUSPENDED'::public.admin_members_status_enum,
              seat_id = CASE WHEN $3 THEN NULL ELSE seat_id END,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId, shouldReleaseSeat],
    );

    if (shouldReleaseSeat && member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats
            SET status = 'FREE'::public.admin_seats_status_enum,
                revision = revision + 1,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $3::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, member.seat_id, member.branch_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
                occupied_till = $4::date,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $3::uuid AND member_id = $2::uuid
            AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum
            AND deleted_at IS NULL`,
        [libraryId, memberId, member.branch_id, businessDate],
      );
    }

    await recordAutoSuspendAuditAndOutbox(manager, {
      actor,
      libraryId,
      memberId,
      operation: 'MEMBER_SUSPENDED',
      eventType: MANAGER_AUTO_SUSPEND_EVENTS.EXECUTED,
      detail: reason ? `Suspended member: ${reason}` : 'Suspended member via auto-suspend action',
      oldValue: {
        status: member.status,
        seatId: member.seat_id,
        dueFeeMinorText: member.due_fee_minor_text,
        revision: Number(member.revision),
      },
      newValue: {
        status: 'SUSPENDED',
        seatReleased: shouldReleaseSeat && Boolean(member.seat_id),
        reason: reason ?? null,
        revision: Number(member.revision) + 1,
      },
      payload: {
        memberId,
        branchId: member.branch_id,
        seatReleased: shouldReleaseSeat && Boolean(member.seat_id),
        reason: reason ?? null,
      },
    });

    return this.readRepo.getMemberItem(manager, libraryId, memberId, businessDate);
  }

  async reinstateMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    businessDate: string,
    reason: string | undefined,
    actor: ManagerAutoSuspendActorContext,
  ): Promise<ManagerFinanceAutoSuspendItemDomain> {
    const member = await this.lockOwnedMember(manager, libraryId, memberId, actor);

    // Keep dues intact on reinstate (no silent revenue write-off); match Admin restore contract.
    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE'::public.admin_members_status_enum,
              consecutive_absent_days = 0,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId],
    );
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'ACTIVE'::public.manager_member_subscriptions_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND status::text = 'SUSPENDED' AND deleted_at IS NULL`,
      [libraryId, memberId],
    );

    await recordAutoSuspendAuditAndOutbox(manager, {
      actor,
      libraryId,
      memberId,
      operation: 'MEMBER_REINSTATED',
      eventType: MANAGER_AUTO_SUSPEND_EVENTS.MEMBER_RESTORED,
      detail: reason ? `Reinstated member: ${reason}` : 'Reinstated member via auto-suspend action',
      oldValue: {
        status: member.status,
        feeStatus: member.fee_status,
        dueFeeMinorText: member.due_fee_minor_text,
        consecutiveAbsentDays: Number(member.consecutive_absent_days),
        revision: Number(member.revision),
      },
      newValue: {
        status: 'ACTIVE',
        feeStatus: member.fee_status,
        dueFeeMinorText: member.due_fee_minor_text,
        consecutiveAbsentDays: 0,
        reason: reason ?? null,
        revision: Number(member.revision) + 1,
      },
      payload: {
        memberId,
        branchId: member.branch_id,
        previousDueFeeMinorText: member.due_fee_minor_text,
        reason: reason ?? null,
      },
    });

    return this.readRepo.getMemberItem(manager, libraryId, memberId, businessDate);
  }
}
