// RESPONSIBILITY: Branch-scoped profile resource lookup and atomic seat-swap helper for members directory.
// FLOW: ManagerMembersDirectoryRepository.updateMemberProfile -> manager-members-directory-profile.helper.ts

import { MANAGER_MEMBERS_DIRECTORY_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import { ManagerMembersDirectoryConflictException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { UpdateManagerMemberProfileDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';

export interface ResolvedMemberRefs {
  readonly planId: string | null;
  readonly shiftId: string | null;
  readonly seatId: string | null;
  readonly lockerId: string | null;
}

export async function resolveBranchScopedMemberRefs(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  currentSeatId: string | null,
  dto: UpdateManagerMemberProfileDto,
): Promise<ResolvedMemberRefs> {
  let planId: string | null = null;
  if (dto.type?.trim()) {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_membership_plans WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(name) = LOWER($2) LIMIT 1`,
      [libraryId, dto.type.trim()],
    )) as Array<{ id: string }>;
    planId = rows[0]?.id ?? null;
  }

  let shiftId: string | null = null;
  if (dto.shift?.trim()) {
    const primaryShift = dto.shift.split('+')[0].split('(')[0].trim();
    const rows = (await manager.query(
      `SELECT id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        AND (LOWER(name) = LOWER($3) OR LOWER(name) LIKE LOWER($4)) LIMIT 1`,
      [libraryId, branchId, primaryShift, `%${primaryShift}%`],
    )) as Array<{ id: string }>;
    shiftId = rows[0]?.id ?? null;
  }

  let seatId: string | null = null;
  if (dto.seat?.trim() && dto.seat.trim().toLowerCase() !== 'none') {
    const rows = (await manager.query(
      `SELECT id, status::text AS status FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND LOWER(seat_code) = LOWER($3)
        LIMIT 1 FOR UPDATE`,
      [libraryId, branchId, dto.seat.trim()],
    )) as Array<{ id: string; status: string }>;
    if (rows[0] && rows[0].id !== currentSeatId && rows[0].status === 'OCCUPIED') {
      throw new ManagerMembersDirectoryConflictException('Target seat is already occupied');
    }
    seatId = rows[0]?.id ?? null;
  }

  let lockerId: string | null = null;
  if (dto.locker?.trim() && dto.locker.trim().toLowerCase() !== 'none') {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND LOWER(locker_code) = LOWER($3) LIMIT 1`,
      [libraryId, branchId, dto.locker.trim()],
    )) as Array<{ id: string }>;
    lockerId = rows[0]?.id ?? null;
  }

  return { planId, shiftId, seatId, lockerId };
}

export async function swapMemberSeats(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  oldSeatId: string | null,
  newSeatId: string | null,
): Promise<Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }>> {
  if (!newSeatId || newSeatId === oldSeatId) return [];
  const events: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [];
  if (oldSeatId) {
    await manager.query(
      `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, oldSeatId],
    );
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: oldSeatId, payload: { branchId, status: 'FREE' } });
  }
  await manager.query(
    `UPDATE public.admin_seats SET status = 'OCCUPIED'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, branchId, newSeatId],
  );
  events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: newSeatId, payload: { branchId, status: 'OCCUPIED' } });
  return events;
}
