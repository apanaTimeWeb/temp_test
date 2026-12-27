// RESPONSIBILITY: Branch-scoped profile lookup, phone blacklist/dup guards, and atomic seat/locker/history swaps.
// FLOW: ManagerMembersDirectoryRepository.updateMemberProfile -> manager-members-directory-profile.helper.ts

import { randomUUID } from 'node:crypto';

import { MANAGER_MEMBERS_DIRECTORY_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import { ManagerMembersDirectoryConflictException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { UpdateManagerMemberProfileDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';

export interface ResolvedMemberRefs {
  readonly planId: string | null;
  readonly shiftId: string | null;
  readonly seatId: string | null;
  readonly lockerId: string | null;
  readonly clearSeat: boolean;
  readonly clearLocker: boolean;
}

type OutboxEvent = { eventType: string; aggregateId: string; payload: Record<string, unknown> };

export async function assertProfilePhoneAllowed(
  manager: EntityManager, libraryId: string, branchId: string, memberId: string, newPhone?: string,
): Promise<void> {
  const digits = String(newPhone ?? '').replace(/\D/g, '').slice(-10);
  if (digits.length < 7) return;
  const banRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, branchId, digits],
  )) as Array<{ id: string }>;
  if (banRows[0]) throw new ManagerMembersDirectoryConflictException('Phone number belongs to a blacklisted entry');
  const dupRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND id <> $2::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, memberId, digits],
  )) as Array<{ id: string }>;
  if (dupRows[0]) throw new ManagerMembersDirectoryConflictException('Another active member already uses this phone number');
}

export async function resolveBranchScopedMemberRefs(
  manager: EntityManager, libraryId: string, branchId: string,
  currentSeatId: string | null, currentLockerId: string | null, dto: UpdateManagerMemberProfileDto,
): Promise<ResolvedMemberRefs> {
  let planId: string | null = null;
  if (dto.type?.trim()) {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(name) = LOWER($2)
          AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($3::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $3::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
        LIMIT 1`,
      [libraryId, dto.type.trim(), branchId],
    )) as Array<{ id: string }>;
    planId = rows[0]?.id ?? null;
  }

  let shiftId: string | null = null;
  if (dto.shift?.trim()) {
    const primaryShift = dto.shift.split('+')[0].split('(')[0].trim();
    const escaped = primaryShift.replaceAll(/[\\%_]/g, '\\$&');
    const rows = (await manager.query(
      `SELECT id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        AND (LOWER(name) = LOWER($3) OR LOWER(name) LIKE LOWER($4) ESCAPE '\\') LIMIT 1`,
      [libraryId, branchId, primaryShift, `%${escaped}%`],
    )) as Array<{ id: string }>;
    shiftId = rows[0]?.id ?? null;
  }

  const clearSeat = Boolean(dto.clearSeat) || dto.seat?.trim().toLowerCase() === 'none';
  let seatId: string | null = null;
  if (!clearSeat && dto.seat?.trim()) {
    const rows = (await manager.query(
      `SELECT id, status::text AS status FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND LOWER(seat_code) = LOWER($3)
        LIMIT 1 FOR UPDATE`,
      [libraryId, branchId, dto.seat.trim()],
    )) as Array<{ id: string; status: string }>;
    if (rows[0] && rows[0].id !== currentSeatId && rows[0].status !== 'FREE') {
      throw new ManagerMembersDirectoryConflictException('Target seat is not available');
    }
    seatId = rows[0]?.id ?? null;
  }

  const clearLocker = Boolean(dto.clearLocker) || dto.locker?.trim().toLowerCase() === 'none';
  let lockerId: string | null = null;
  if (!clearLocker && dto.locker?.trim()) {
    const rows = (await manager.query(
      `SELECT id, status::text AS status FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND LOWER(locker_code) = LOWER($3)
        LIMIT 1 FOR UPDATE`,
      [libraryId, branchId, dto.locker.trim()],
    )) as Array<{ id: string; status: string }>;
    if (rows[0] && rows[0].id !== currentLockerId && rows[0].status !== 'FREE') {
      throw new ManagerMembersDirectoryConflictException('Target locker is not available');
    }
    lockerId = rows[0]?.id ?? null;
  }

  return { planId, shiftId, seatId, lockerId, clearSeat, clearLocker };
}

export async function swapMemberSeats(
  manager: EntityManager, libraryId: string, branchId: string,
  oldSeatId: string | null, newSeatId: string | null,
  ctx?: { readonly memberId: string; readonly shiftId: string | null; readonly lockerId: string | null; readonly businessDate: string; readonly clearSeat: boolean },
): Promise<OutboxEvent[]> {
  const effectiveNew = ctx?.clearSeat ? null : newSeatId;
  if (!ctx?.clearSeat && (!effectiveNew || effectiveNew === oldSeatId)) return [];
  const events: OutboxEvent[] = [];
  if (oldSeatId && oldSeatId !== effectiveNew) {
    await manager.query(
      `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, oldSeatId],
    );
    if (ctx) {
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
                occupied_till = CASE WHEN $3::date >= occupied_from THEN $3::date ELSE NULL END,
                duration_days = CASE WHEN $3::date >= occupied_from THEN GREATEST(0, ($3::date - occupied_from)) ELSE 0 END,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
        [libraryId, branchId, ctx.businessDate, ctx.memberId],
      );
    }
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: oldSeatId, payload: { branchId, status: 'FREE' } });
  }
  if (effectiveNew && effectiveNew !== oldSeatId) {
    await manager.query(
      `UPDATE public.admin_seats SET status = 'OCCUPIED'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, effectiveNew],
    );
    if (ctx) {
      await manager.query(
        `INSERT INTO public.manager_seat_allocation_history (id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, 30, 'Seat Change', 'ACTIVE'::public.manager_seat_allocation_history_status_enum)`,
        [randomUUID(), libraryId, branchId, effectiveNew, ctx.memberId, ctx.shiftId, ctx.lockerId, ctx.businessDate],
      );
    }
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: effectiveNew, payload: { branchId, status: 'OCCUPIED' } });
  }
  return events;
}

export async function swapMemberLockers(
  manager: EntityManager, libraryId: string, branchId: string, memberId: string,
  oldLockerId: string | null, newLockerId: string | null, clearLocker: boolean, businessDate: string, actorId: string | null,
): Promise<OutboxEvent[]> {
  const effectiveNew = clearLocker ? null : newLockerId;
  if (!clearLocker && (!effectiveNew || effectiveNew === oldLockerId)) return [];
  const events: OutboxEvent[] = [];
  if (oldLockerId && oldLockerId !== effectiveNew) {
    await manager.query(
      `UPDATE public.admin_lockers SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, oldLockerId],
    );
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.LOCKER_UPDATED, aggregateId: oldLockerId, payload: { branchId, status: 'FREE' } });
  }
  if (effectiveNew && effectiveNew !== oldLockerId) {
    await manager.query(
      `UPDATE public.admin_lockers SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $4::uuid, allotted_date = $5::date, allotted_by_staff_id = $6::uuid, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, effectiveNew, memberId, businessDate, actorId],
    );
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.LOCKER_UPDATED, aggregateId: effectiveNew, payload: { branchId, memberId, status: 'OCCUPIED' } });
  }
  return events;
}
