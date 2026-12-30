// RESPONSIBILITY: Transactional SQL helpers for releasing overdue member seats safely across branches and shifts.
// FLOW: ManagerFinanceRenewalsRepository -> manager-finance-renewals-seat.helper.ts -> PostgreSQL

import { MANAGER_RENEWALS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import {
  ManagerFinanceRenewalsConflictException,
  ManagerFinanceRenewalsForbiddenException,
  ManagerFinanceRenewalsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceRenewalReleaseSeatResultDomain } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

const ACTOR_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Resolves a verified actor UUID into a human display name for admin_payments.received_by. */
export async function resolveRenewalActorDisplayName(
  manager: EntityManager,
  libraryId: string,
  actorId: string | undefined,
): Promise<string> {
  const raw = actorId?.trim() ?? '';
  if (!raw) return 'Manager';
  if (!ACTOR_UUID_RE.test(raw)) return raw.slice(0, 120);
  const staffRows = (await manager.query(
    `SELECT NULLIF(BTRIM(name), '') AS "displayName"
       FROM public.admin_staff
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND (id = $2::uuid OR master_user_id = $2::uuid)
      LIMIT 1`,
    [libraryId, raw],
  )) as Array<{ displayName?: string | null }>;
  if (staffRows[0]?.displayName) return staffRows[0].displayName.slice(0, 120);
  const userRows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), '')) AS "displayName"
       FROM public.users
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [raw],
  )) as Array<{ displayName?: string | null }>;
  return userRows[0]?.displayName?.slice(0, 120) || 'Manager';
}

async function releaseMemberSeatAndExpireSubTx(
  manager: EntityManager,
  libraryId: string,
  member: { id: string; branch_id: string; seat_id: string | null; locker_id?: string | null },
  businessDate?: string,
): Promise<void> {
  if (member.locker_id) {
    // Release locker back to FREE while preserving physical key_number (never wipe key_number = NULL).
    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'FREE'::public.admin_lockers_status_enum,
              allotted_member_id = NULL,
              allotted_date = NULL,
              expiry_date = NULL,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
          AND allotted_member_id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.locker_id, member.id],
    );
  }
  if (member.seat_id) {
    // Only mark seat FREE when no other ACTIVE member occupies the same seat (e.g. different shift).
    await manager.query(
      `UPDATE public.admin_seats s
          SET status = 'FREE'::public.admin_seats_status_enum, revision = s.revision + 1, updated_at = NOW()
        WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = $3::uuid AND s.deleted_at IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.admin_members other
             WHERE other.library_id = $1::uuid AND other.branch_id = $2::uuid AND other.seat_id = $3::uuid
               AND other.id <> $4::uuid AND other.status::text = 'ACTIVE' AND other.deleted_at IS NULL
          )`,
      [libraryId, member.branch_id, member.seat_id, member.id],
    );
    const effectiveTillSql = `COALESCE($4::date, (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)`;
    await manager.query(
      `UPDATE public.manager_seat_allocation_history
          SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
              occupied_till = CASE WHEN (${effectiveTillSql}) >= occupied_from THEN (${effectiveTillSql}) ELSE NULL END,
              duration_days = CASE WHEN (${effectiveTillSql}) >= occupied_from THEN GREATEST(0, ((${effectiveTillSql}) - occupied_from)) ELSE 0 END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.id, businessDate ?? null],
    );
  }
  await manager.query(
    `UPDATE public.admin_members
        SET seat_id = NULL, locker_id = NULL, status = 'EXPIRED'::public.admin_members_status_enum, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
        AND status::text <> 'BLOCKED' AND deleted_at IS NULL`,
    [libraryId, member.branch_id, member.id],
  );
  await manager.query(
    `UPDATE public.manager_member_subscriptions
        SET status = 'EXPIRED'::public.manager_member_subscriptions_status_enum, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status = 'ACTIVE'::public.manager_member_subscriptions_status_enum AND deleted_at IS NULL`,
    [libraryId, member.branch_id, member.id],
  );
}

/** Releases one overdue member seat using valid live PG FREE and EXPIRED enums with revision bump. */
export async function releaseSingleSeatTx(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  actor: ManagerRenewalsActorContext,
  businessDate?: string,
): Promise<ManagerFinanceRenewalReleaseSeatResultDomain> {
  const rows = (await manager.query(
    `SELECT id, branch_id, seat_id, locker_id, status::text AS status, expiry_date::text AS expiry_date,
            COALESCE($3::date, (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)::text AS eff_date
       FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, memberId, businessDate ?? null],
  )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null; status?: string; expiry_date?: string | null; eff_date?: string | null }>;
  const member = rows[0];
  if (!member) throw new ManagerFinanceRenewalsNotFoundException('Member not found');
  if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
    throw new ManagerFinanceRenewalsForbiddenException('Cross-branch access denied');
  }
  if ((member.status ?? '').toUpperCase() === 'BLOCKED') {
    throw new ManagerFinanceRenewalsConflictException('Blocked member status cannot be downgraded to EXPIRED');
  }
  const graceDays = MANAGER_RENEWALS_LIMITS.AUTO_RELEASE_GRACE_DAYS;
  if (member.expiry_date && member.eff_date) {
    const expMs = Date.parse(`${member.expiry_date.slice(0, 10)}T00:00:00Z`);
    const curMs = Date.parse(`${member.eff_date.slice(0, 10)}T00:00:00Z`);
    const daysOverdue = Number.isFinite(expMs) && Number.isFinite(curMs) ? Math.floor((curMs - expMs) / 86_400_000) : 0;
    if (daysOverdue <= graceDays) {
      throw new ManagerFinanceRenewalsConflictException(`Seat cannot be released before the ${graceDays}-day post-expiry grace period ends`);
    }
  }
  await releaseMemberSeatAndExpireSubTx(manager, libraryId, member, businessDate);
  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_members', resourceId: memberId,
    operation: 'FINANCE_SEAT_RELEASED', detail: `Released overdue member seat ${member.seat_id ?? 'none'}`,
    oldValue: { seatId: member.seat_id }, newValue: { seatId: null, status: 'EXPIRED' },
  });
  return { releasedCount: 1, releasedIds: [memberId] };
}

/** Auto-releases seats overdue past tenant-date grace window strictly per branch and shift occupancy. */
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
    `SELECT id, branch_id, seat_id, locker_id FROM public.admin_members
      WHERE library_id = $1::uuid${branchWhere} AND deleted_at IS NULL AND expiry_date IS NOT NULL
        AND status::text <> 'BLOCKED'
        AND expiry_date < ($2::date - $3::int) AND (seat_id IS NOT NULL OR locker_id IS NOT NULL)
      FOR UPDATE`,
    params,
  )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null }>;
  if (candidates.length === 0) return { releasedCount: 0, releasedIds: [] };

  const memberIds: string[] = [];
  for (const candidate of candidates) {
    await releaseMemberSeatAndExpireSubTx(manager, libraryId, candidate, businessDate);
    memberIds.push(candidate.id);
  }
  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_members', resourceId: memberIds[0],
    operation: 'FINANCE_SEATS_AUTO_RELEASED', detail: `Auto-released ${memberIds.length} overdue seats`,
    oldValue: { count: memberIds.length }, newValue: { releasedIds: memberIds, status: 'EXPIRED' },
  });
  return { releasedCount: memberIds.length, releasedIds: memberIds };
}
