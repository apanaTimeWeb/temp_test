// RESPONSIBILITY: Transactional seat swap/relocation helper for manager seats matrix.
// FLOW: ManagerSeatsMatrixRepository.swapSeats -> manager-seats-matrix-swap.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  MANAGER_SEATS_MATRIX_EVENTS,
  MANAGER_SEATS_MATRIX_MAX_REASON_LEN,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixForbiddenException,
  ManagerSeatsMatrixNotFoundException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import {
  recordSeatMatrixAuditAndOutbox,
  resolveTenantBusinessDate,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-audit.helper.js';
import { sanitizeMatText } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { SwapManagerMatrixSeatsDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import type {
  ManagerSeatsMatrixActorContext,
  ManagerSeatsMatrixOutboxEventItem,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

export async function executeSeatSwapTx(
  manager: EntityManager,
  libraryId: string,
  dto: SwapManagerMatrixSeatsDto,
  scopedBranchId: string | undefined,
  actor: ManagerSeatsMatrixActorContext,
): Promise<string> {
  if (dto.sourceSeatId === dto.targetSeatId) {
    throw new ManagerSeatsMatrixValidationException('Source and target seats must be distinct');
  }
  const seatRows = (await manager.query(
    `SELECT id, branch_id, status, shift_id FROM public.admin_seats
      WHERE library_id = $1::uuid AND id IN ($2::uuid, $3::uuid) AND deleted_at IS NULL
      ORDER BY id ASC FOR UPDATE`,
    [libraryId, dto.sourceSeatId, dto.targetSeatId],
  )) as Array<{ id: string; branch_id: string; status: string; shift_id: string | null }>;
  const sourceSeat = seatRows.find((s) => s.id === dto.sourceSeatId);
  const targetSeat = seatRows.find((s) => s.id === dto.targetSeatId);
  if (!sourceSeat || !targetSeat) throw new ManagerSeatsMatrixNotFoundException('Source or target seat not found');
  if (sourceSeat.branch_id !== targetSeat.branch_id) throw new ManagerSeatsMatrixForbiddenException('Cross-branch seat swap denied');
  if (scopedBranchId && sourceSeat.branch_id !== scopedBranchId) throw new ManagerSeatsMatrixForbiddenException('Cross-branch access denied');
  if (sourceSeat.status === 'MAINTENANCE' || targetSeat.status === 'MAINTENANCE') {
    throw new ManagerSeatsMatrixConflictException('Cannot swap seats marked under maintenance');
  }

  const branchId = sourceSeat.branch_id;
  const occupants = (await manager.query(
    `SELECT id, seat_id, shift_id, locker_id FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id IN ($3::uuid, $4::uuid)
        AND deleted_at IS NULL AND status = 'ACTIVE'::public.admin_members_status_enum
      ORDER BY id ASC FOR UPDATE`,
    [libraryId, branchId, dto.sourceSeatId, dto.targetSeatId],
  )) as Array<{ id: string; seat_id: string; shift_id: string | null; locker_id: string | null }>;
  const sourceMember = occupants.find((m) => m.seat_id === dto.sourceSeatId);
  const targetMember = occupants.find((m) => m.seat_id === dto.targetSeatId);
  if (!sourceMember) throw new ManagerSeatsMatrixValidationException('Source seat has no active assigned member');

  const businessDate = await resolveTenantBusinessDate(manager, libraryId);
  const reason = sanitizeMatText(dto.reason, MANAGER_SEATS_MATRIX_MAX_REASON_LEN) ?? 'Seat Swap';
  await manager.query(
    `UPDATE public.manager_seat_allocation_history
        SET status = 'COMPLETED'::public.manager_seat_allocation_history_status_enum, occupied_till = $5::date, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id IN ($3::uuid, $4::uuid)
        AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
    [libraryId, branchId, dto.sourceSeatId, dto.targetSeatId, businessDate],
  );
  const outboxEvents: ManagerSeatsMatrixOutboxEventItem[] = [
    { eventType: MANAGER_SEATS_MATRIX_EVENTS.SEAT_ALLOCATED, aggregateId: dto.targetSeatId, payload: { sourceSeatId: dto.sourceSeatId, targetSeatId: dto.targetSeatId, branchId, mode: targetMember ? 'SWAP' : 'RELOCATE' } },
    { eventType: MANAGER_SEATS_MATRIX_EVENTS.MEMBER_UPDATED, aggregateId: sourceMember.id, payload: { memberId: sourceMember.id, seatId: dto.targetSeatId, branchId } },
  ];
  if (!targetMember) {
    await manager.query(`UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, branchId, dto.sourceSeatId]);
    await manager.query(`UPDATE public.admin_seats SET status = 'OCCUPIED'::public.admin_seats_status_enum, shift_id = COALESCE($4::uuid, shift_id), revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, branchId, dto.targetSeatId, sourceMember.shift_id]);
    await manager.query(`UPDATE public.admin_members SET seat_id = $4::uuid, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, branchId, sourceMember.id, dto.targetSeatId]);
    await manager.query(`INSERT INTO public.manager_seat_allocation_history (id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, 30, $9, 'ACTIVE'::public.manager_seat_allocation_history_status_enum)`, [randomUUID(), libraryId, branchId, dto.targetSeatId, sourceMember.id, sourceMember.shift_id, sourceMember.locker_id, businessDate, reason]);
    outboxEvents.push({ eventType: MANAGER_SEATS_MATRIX_EVENTS.SEAT_VACATED, aggregateId: dto.sourceSeatId, payload: { seatId: dto.sourceSeatId, branchId } });
  } else {
    await manager.query(`UPDATE public.admin_seats SET revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id IN ($3::uuid, $4::uuid) AND deleted_at IS NULL`, [libraryId, branchId, dto.sourceSeatId, dto.targetSeatId]);
    await manager.query(`UPDATE public.admin_members SET seat_id = $4::uuid, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, branchId, sourceMember.id, dto.targetSeatId]);
    await manager.query(`UPDATE public.admin_members SET seat_id = $4::uuid, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, branchId, targetMember.id, dto.sourceSeatId]);
    await manager.query(`INSERT INTO public.manager_seat_allocation_history (id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, 30, $9, 'ACTIVE'::public.manager_seat_allocation_history_status_enum), ($10::uuid, $2::uuid, $3::uuid, $11::uuid, $12::uuid, $13::uuid, $14::uuid, $8::date, 30, $9, 'ACTIVE'::public.manager_seat_allocation_history_status_enum)`, [randomUUID(), libraryId, branchId, dto.targetSeatId, sourceMember.id, sourceMember.shift_id, sourceMember.locker_id, businessDate, reason, randomUUID(), dto.sourceSeatId, targetMember.id, targetMember.shift_id, targetMember.locker_id]);
    outboxEvents.push({ eventType: MANAGER_SEATS_MATRIX_EVENTS.MEMBER_UPDATED, aggregateId: targetMember.id, payload: { memberId: targetMember.id, seatId: dto.sourceSeatId, branchId } });
  }
  await recordSeatMatrixAuditAndOutbox(manager, {
    actor, libraryId, operation: targetMember ? 'SEATS_SWAPPED' : 'SEAT_RELOCATED', resourceId: dto.targetSeatId,
    detail: `Seats ${targetMember ? 'swapped' : 'relocated'} (${dto.sourceSeatId} -> ${dto.targetSeatId})`,
    oldValue: { sourceSeatId: dto.sourceSeatId, targetSeatId: dto.targetSeatId }, newValue: { branchId, mode: targetMember ? 'SWAP' : 'RELOCATE' }, outboxEvents,
  });
  return businessDate;
}
