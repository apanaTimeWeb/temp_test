// RESPONSIBILITY: Transactional seat release, create, update, swap, and delegated read repository (Rule 75).
// FLOW: ManagerSeatsMatrixService -> ManagerSeatsMatrixRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_SEATS_MATRIX_EVENTS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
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
import { ManagerSeatsMatrixRepositoryBase } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base.repository.js';
import { executeCreateSeatTx } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-create.helper.js';
import {
  queryBranchShifts,
  queryCandidatesPaged,
  querySeatHistoryPaged,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-read.helper.js';
import { executeSeatSwapTx } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-swap.helper.js';
import { sanitizeMatText } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatMatrixItemDomain } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type {
  CreateManagerMatrixSeatDto,
  ManagerSeatsMatrixQueryDto,
  SwapManagerMatrixSeatsDto,
  UpdateManagerMatrixSeatDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import type {
  ManagerSeatsMatrixActorContext,
  ManagerSeatsMatrixOutboxEventItem,
  SeatMatrixCandidateRow,
  SeatMatrixHistoryItem,
  SeatMatrixShiftRow,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

/** [Scope: TENANT_DB] Command and read repository for manager seats matrix (<= 200L). */
@Injectable()
export class ManagerSeatsMatrixRepository extends ManagerSeatsMatrixRepositoryBase {
  async releaseSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    scopedBranchId: string | undefined,
    actor: ManagerSeatsMatrixActorContext,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const seatRows = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_seats WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, seatId],
    )) as Array<{ id: string; branch_id: string; status: string }>;
    const seat = seatRows[0];
    if (!seat) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    if (scopedBranchId && seat.branch_id !== scopedBranchId) throw new ManagerSeatsMatrixForbiddenException('Cross-branch seat release denied');

    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    // OPS-09: Guard shared-seat occupants before freeing and surface retained lockers honestly.
    const linkedOccupants = (await manager.query(
      `SELECT id, locker_id FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid AND deleted_at IS NULL
        ORDER BY id ASC FOR UPDATE`,
      [libraryId, seat.branch_id, seatId],
    )) as Array<{ id: string; locker_id?: string | null }>;
    if (linkedOccupants.length > 1) {
      throw new ManagerSeatsMatrixConflictException('Shared seat has multiple linked occupants; vacate individual members before freeing the seat.');
    }
    const retainedLockerCount = linkedOccupants.filter((o) => Boolean(o.locker_id)).length;
    await manager.query(
      `UPDATE public.admin_seats s SET status = 'FREE'::public.admin_seats_status_enum, shift_id = NULL, revision = s.revision + 1, updated_at = NOW()
        WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = $3::uuid AND s.deleted_at IS NULL
          AND (SELECT COUNT(*) FROM public.admin_members om WHERE om.library_id = $1::uuid AND om.branch_id = $2::uuid AND om.seat_id = s.id AND om.deleted_at IS NULL) <= 1`,
      [libraryId, seat.branch_id, seatId],
    );
    const rawFreed: unknown = await manager.query(
      `UPDATE public.admin_members SET seat_id = NULL, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid AND deleted_at IS NULL RETURNING id`,
      [libraryId, seat.branch_id, seatId],
    );
    const freedMembers = (Array.isArray(rawFreed) && Array.isArray(rawFreed[0]) ? rawFreed[0] : Array.isArray(rawFreed) ? rawFreed : []) as Array<{ id: string }>;
    await manager.query(
      `UPDATE public.manager_seat_allocation_history
          SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
              occupied_till = CASE WHEN $4::date >= occupied_from THEN $4::date ELSE NULL END,
              duration_days = CASE WHEN $4::date >= occupied_from THEN GREATEST(0, ($4::date - occupied_from)) ELSE 0 END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
      [libraryId, seat.branch_id, seatId, businessDate],
    );
    const outboxEvents: ManagerSeatsMatrixOutboxEventItem[] = [
      { eventType: MANAGER_SEATS_MATRIX_EVENTS.SEAT_VACATED, aggregateId: seatId, payload: { seatId, branchId: seat.branch_id, releasedMemberCount: freedMembers.length, retainedLockerCount } },
      ...freedMembers.map((m) => ({ eventType: MANAGER_SEATS_MATRIX_EVENTS.MEMBER_UPDATED, aggregateId: m.id, payload: { memberId: m.id, seatId: null, branchId: seat.branch_id } })),
    ];
    await recordSeatMatrixAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SEAT_RELEASED', resourceId: seatId,
      detail: retainedLockerCount > 0
        ? `Seat released (${freedMembers.length} member(s)); ${retainedLockerCount} linked locker(s) retained pending key return`
        : `Seat released (${freedMembers.length} member(s))`,
      oldValue: { status: seat.status }, newValue: { status: 'FREE', branchId: seat.branch_id, retainedLockerCount }, outboxEvents,
    });
    return this.getSeatMatrixItemById(manager, libraryId, seatId, businessDate);
  }

  listCandidatesPaged(manager: EntityManager, libraryId: string, branchId?: string, query?: ManagerSeatsMatrixQueryDto): Promise<{ items: SeatMatrixCandidateRow[]; total: number; page: number; limit: number }> {
    return queryCandidatesPaged(manager, libraryId, branchId, query);
  }

  listBranchShifts(manager: EntityManager, libraryId: string, branchId?: string): Promise<SeatMatrixShiftRow[]> {
    return queryBranchShifts(manager, libraryId, branchId);
  }

  listSeatHistoryPaged(manager: EntityManager, libraryId: string, seatId: string, branchId?: string, query?: ManagerSeatsMatrixQueryDto): Promise<{ items: SeatMatrixHistoryItem[]; total: number; page: number; limit: number }> {
    return querySeatHistoryPaged(manager, libraryId, seatId, branchId, query);
  }

  async createSeat(manager: EntityManager, libraryId: string, dto: CreateManagerMatrixSeatDto, scopedBranchId: string | undefined, actor: ManagerSeatsMatrixActorContext): Promise<ManagerSeatMatrixItemDomain> {
    const { seatId, businessDate } = await executeCreateSeatTx(manager, libraryId, dto, scopedBranchId, actor);
    return this.getSeatMatrixItemById(manager, libraryId, seatId, businessDate);
  }

  async updateSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    dto: UpdateManagerMatrixSeatDto,
    scopedBranchId: string | undefined,
    actor: ManagerSeatsMatrixActorContext,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const existingRows = (await manager.query(
      `SELECT id, branch_id, status, zone_label, COALESCE(socket_available, false) AS socket_available FROM public.admin_seats WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, seatId],
    )) as Array<{ id: string; branch_id: string; status: string; zone_label: string | null; socket_available?: boolean }>;
    const existing = existingRows[0];
    if (!existing) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    if (scopedBranchId && existing.branch_id !== scopedBranchId) throw new ManagerSeatsMatrixForbiddenException('Cross-branch seat update denied');

    // OPS-09: Block direct OCCUPIED or RESERVED transitions at repository layer without allocation workflow.
    const nextSeatStatus = String(dto.status ?? '').toUpperCase();
    if (nextSeatStatus === 'OCCUPIED' || nextSeatStatus === 'RESERVED') {
      throw new ManagerSeatsMatrixValidationException(`Seat status cannot be updated directly to ${nextSeatStatus}; use seat allocation instead.`);
    }
    if (dto.status && (dto.status === 'FREE' || dto.status === 'MAINTENANCE' || dto.status === 'BROKEN')) {
      const activeOcc = (await manager.query(
        `SELECT id FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, existing.branch_id, seatId],
      )) as Array<{ id: string }>;
      if (existing.status === 'OCCUPIED' || activeOcc.length > 0) {
        throw new ManagerSeatsMatrixConflictException('Release occupied seat before changing seat status');
      }
    }

    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    const hasWing = Object.prototype.hasOwnProperty.call(dto, 'wing') && dto.wing !== undefined;
    const wing = hasWing ? (sanitizeMatText(dto.wing, 64) ?? null) : null;
    const hasNote = Object.prototype.hasOwnProperty.call(dto, 'maintenanceNote') && dto.maintenanceNote !== undefined;
    const note = hasNote ? (sanitizeMatText(dto.maintenanceNote, 255) ?? null) : null;
    const hasSocket = typeof dto.socketAvailable === 'boolean';
    await manager.query(
      `UPDATE public.admin_seats
          SET status = COALESCE($4::public.admin_seats_status_enum, status),
              zone_label = CASE WHEN $5::boolean THEN $6 ELSE zone_label END,
              maintenance_note = CASE WHEN $7::boolean THEN $8 ELSE maintenance_note END,
              socket_available = CASE WHEN $9::boolean THEN $10::boolean ELSE socket_available END,
              last_maintenance_date = CASE WHEN $4::public.admin_seats_status_enum IN ('MAINTENANCE'::public.admin_seats_status_enum, 'BROKEN'::public.admin_seats_status_enum) THEN $11::date ELSE last_maintenance_date END,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, existing.branch_id, seatId, dto.status ?? null, hasWing, wing, hasNote, note, hasSocket, dto.socketAvailable ?? false, businessDate],
    );
    await recordSeatMatrixAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SEAT_UPDATED', resourceId: seatId, detail: `Updated seat status/zone/socket`,
      oldValue: { status: existing.status, wing: existing.zone_label, socketAvailable: existing.socket_available },
      newValue: { status: dto.status ?? existing.status, wing: hasWing ? wing : existing.zone_label, socketAvailable: hasSocket ? dto.socketAvailable : existing.socket_available },
      outboxEvents: [{ eventType: MANAGER_SEATS_MATRIX_EVENTS.STATUS_UPDATED, aggregateId: seatId, payload: { seatId, branchId: existing.branch_id, status: dto.status ?? existing.status } }],
    });
    return this.getSeatMatrixItemById(manager, libraryId, seatId, businessDate);
  }

  async swapSeats(manager: EntityManager, libraryId: string, dto: SwapManagerMatrixSeatsDto, scopedBranchId: string | undefined, actor: ManagerSeatsMatrixActorContext): Promise<ManagerSeatMatrixItemDomain> {
    const businessDate = await executeSeatSwapTx(manager, libraryId, dto, scopedBranchId, actor);
    return this.getSeatMatrixItemById(manager, libraryId, dto.targetSeatId, businessDate);
  }
}
