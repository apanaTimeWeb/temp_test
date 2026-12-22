// RESPONSIBILITY: Transactional SQL helpers for releasing overdue member seats using valid live PG enums.
// FLOW: ManagerFinanceRenewalsRepository -> manager-finance-renewals-seat.helper.ts -> PostgreSQL

import { MANAGER_RENEWALS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import {
  ManagerFinanceRenewalsForbiddenException,
  ManagerFinanceRenewalsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceRenewalReleaseSeatResultDomain } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

/** Releases one overdue member seat using valid live PG FREE and EXPIRED enums with revision bump. */
export async function releaseSingleSeatTx(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  actor: ManagerRenewalsActorContext,
): Promise<ManagerFinanceRenewalReleaseSeatResultDomain> {
  const rows = (await manager.query(
    `SELECT id, branch_id, seat_id FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, memberId],
  )) as Array<{ id: string; branch_id: string; seat_id: string | null }>;
  const member = rows[0];
  if (!member) throw new ManagerFinanceRenewalsNotFoundException('Member not found');
  if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
    throw new ManagerFinanceRenewalsForbiddenException('Cross-branch access denied');
  }
  if (member.seat_id) {
    await manager.query(
      `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.seat_id],
    );
  }
  await manager.query(
    `UPDATE public.admin_members SET seat_id = NULL, status = 'EXPIRED'::public.admin_members_status_enum, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, member.branch_id, memberId],
  );
  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_members', resourceId: memberId,
    operation: 'FINANCE_SEAT_RELEASED', detail: `Released overdue member seat ${member.seat_id ?? 'none'}`,
    oldValue: { seatId: member.seat_id }, newValue: { seatId: null, status: 'EXPIRED' },
  });
  return { releasedCount: 1, releasedIds: [memberId] };
}

/** Auto-releases seats overdue past tenant-date grace window within branch scope. */
export async function autoReleaseSeatsTx(
  manager: EntityManager,
  libraryId: string,
  businessDate: string,
  actor: ManagerRenewalsActorContext,
): Promise<ManagerFinanceRenewalReleaseSeatResultDomain> {
  const params: unknown[] = [libraryId, businessDate, MANAGER_RENEWALS_LIMITS.AUTO_RELEASE_GRACE_DAYS];
  let branchWhere = '';
  if (actor.actorBranchId) {
    params.push(actor.actorBranchId);
    branchWhere = ` AND branch_id = $${params.length}::uuid`;
  }
  const candidates = (await manager.query(
    `SELECT id, branch_id, seat_id FROM public.admin_members
      WHERE library_id = $1::uuid${branchWhere} AND deleted_at IS NULL AND expiry_date IS NOT NULL
        AND expiry_date < ($2::date - $3::int) AND seat_id IS NOT NULL
      FOR UPDATE`,
    params,
  )) as Array<{ id: string; branch_id: string; seat_id: string }>;
  if (candidates.length === 0) return { releasedCount: 0, releasedIds: [] };
  const memberIds = candidates.map((c) => c.id);
  const seatIds = candidates.map((c) => c.seat_id);
  await manager.query(
    `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = ANY($2::uuid[]) AND deleted_at IS NULL`,
    [libraryId, seatIds],
  );
  await manager.query(
    `UPDATE public.admin_members SET seat_id = NULL, status = 'EXPIRED'::public.admin_members_status_enum, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = ANY($2::uuid[]) AND deleted_at IS NULL`,
    [libraryId, memberIds],
  );
  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_members', resourceId: memberIds[0],
    operation: 'FINANCE_SEATS_AUTO_RELEASED', detail: `Auto-released ${memberIds.length} overdue seats`,
    oldValue: { count: memberIds.length }, newValue: { releasedIds: memberIds, status: 'EXPIRED' },
  });
  return { releasedCount: memberIds.length, releasedIds: memberIds };
}
