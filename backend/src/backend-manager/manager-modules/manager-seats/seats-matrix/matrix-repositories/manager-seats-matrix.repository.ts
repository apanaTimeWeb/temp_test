// RESPONSIBILITY: Parameterized SQL repository for manager seats matrix, allocations, and seat transfer/release.
// FLOW: ManagerSeatsMatrixService -> ManagerSeatsMatrixRepository -> PostgreSQL (admin_seats, admin_members, manager_seat_allocation_history)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixNotFoundException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import { ManagerSeatsMatrixRepositoryBase } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatMatrixItemDomain } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type {
  CreateManagerMatrixSeatDto,
  SwapManagerMatrixSeatsDto,
  UpdateManagerMatrixSeatDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';

/**
 * [Scope: TENANT_DB] manager-seats-matrix.repository implementation.
 */
@Injectable()
export class ManagerSeatsMatrixRepository extends ManagerSeatsMatrixRepositoryBase {

  async releaseSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const seatRows = (await manager.query(
      `SELECT id, branch_id FROM public.admin_seats
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, seatId],
    )) as Array<{ id: string; branch_id: string }>;

    const seat = seatRows[0];
    if (!seat) throw new ManagerSeatsMatrixNotFoundException('Seat not found');

    const today = new Date().toISOString().slice(0, 10);
    await manager.query(
      `UPDATE public.admin_seats SET status = 'FREE', updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, seatId],
    );

    await manager.query(
      `UPDATE public.admin_members SET seat_id = NULL, updated_at = NOW()
        WHERE library_id = $1::uuid AND seat_id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, seatId],
    );

    await manager.query(
      `UPDATE public.manager_seat_allocation_history
          SET status = 'RELEASED', occupied_till = $3::date, updated_at = NOW()
        WHERE library_id = $1::uuid AND seat_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [libraryId, seatId, today],
    );

    return this.getSeatMatrixItemById(manager, libraryId, seatId);
  }

  async listCandidates(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ) {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    return (await manager.query(
      `SELECT
        m.id, m.name, m.member_code AS "smartId", m.phone,
        COALESCE(m.gender, 'Male') AS gender,
        COALESCE(m.department, m.category, 'General Studies') AS exam,
        COALESCE(sh.name, 'Morning') AS "preferredShift"
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'${branchClause}
      ORDER BY m.name ASC
      LIMIT 200`,
      params,
    )) as Array<{
      id: string;
      name: string;
      smartId: string;
      phone: string;
      gender: string;
      exam: string;
      preferredShift: string;
    }>;
  }

  async createSeat(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerMatrixSeatDto,
  ): Promise<ManagerSeatMatrixItemDomain> {
    let branchId = dto.branchId?.trim() || null;
    if (!branchId) {
      const settingsRows = (await manager.query(
        `SELECT branch_id FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ branch_id: string }>;
      branchId = settingsRows[0]?.branch_id ?? null;
    }
    if (!branchId) {
      const branchRows = (await manager.query(
        `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ id: string }>;
      branchId = branchRows[0]?.id ?? null;
    }
    if (!branchId) throw new ManagerSeatsMatrixNotFoundException('No active branch found for seat creation');

    const seatCode = dto.seatCode.trim().toUpperCase();
    const dup = (await manager.query(
      `SELECT id FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND UPPER(seat_code) = $3 AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, branchId, seatCode],
    )) as Array<{ id: string }>;
    if (dup[0]) throw new ManagerSeatsMatrixConflictException(`Seat ${seatCode} already exists`);

    const seatId = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_seats (
        id, library_id, branch_id, seat_code, zone_label, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6)`,
      [seatId, libraryId, branchId, seatCode, dto.wing?.trim() || null, dto.status ?? 'FREE'],
    );
    return this.getSeatMatrixItemById(manager, libraryId, seatId);
  }

  async updateSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    dto: UpdateManagerMatrixSeatDto,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const existingRows = (await manager.query(
      `SELECT id, status FROM public.admin_seats
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, seatId],
    )) as Array<{ id: string; status: string }>;
    if (!existingRows[0]) throw new ManagerSeatsMatrixNotFoundException('Seat not found');

    if (dto.status === 'MAINTENANCE' && existingRows[0].status === 'OCCUPIED') {
      throw new ManagerSeatsMatrixConflictException('Release occupied seat before setting maintenance mode');
    }

    await manager.query(
      `UPDATE public.admin_seats
          SET status = COALESCE($3, status),
              zone_label = COALESCE($4, zone_label),
              maintenance_note = COALESCE($5, maintenance_note),
              last_maintenance_date = CASE WHEN $3 = 'MAINTENANCE' THEN CURRENT_DATE ELSE last_maintenance_date END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, seatId, dto.status ?? null, dto.wing?.trim() || null, dto.maintenanceNote?.trim() || null],
    );
    return this.getSeatMatrixItemById(manager, libraryId, seatId);
  }

  async swapSeats(
    manager: EntityManager,
    libraryId: string,
    dto: SwapManagerMatrixSeatsDto,
  ): Promise<ManagerSeatMatrixItemDomain> {
    if (dto.sourceSeatId === dto.targetSeatId) {
      throw new ManagerSeatsMatrixValidationException('Source and target seats must be distinct');
    }

    const seatRows = (await manager.query(
      `SELECT id, branch_id, status, shift_id FROM public.admin_seats
        WHERE library_id = $1::uuid AND id IN ($2::uuid, $3::uuid) AND deleted_at IS NULL
        ORDER BY id ASC
        FOR UPDATE`,
      [libraryId, dto.sourceSeatId, dto.targetSeatId],
    )) as Array<{ id: string; branch_id: string; status: string; shift_id: string | null }>;

    const sourceSeat = seatRows.find((s) => s.id === dto.sourceSeatId);
    const targetSeat = seatRows.find((s) => s.id === dto.targetSeatId);
    if (!sourceSeat || !targetSeat) throw new ManagerSeatsMatrixNotFoundException('Source or target seat not found');
    if (sourceSeat.status === 'MAINTENANCE' || targetSeat.status === 'MAINTENANCE') {
      throw new ManagerSeatsMatrixConflictException('Cannot swap seats marked under maintenance');
    }

    const occupants = (await manager.query(
      `SELECT id, branch_id, seat_id, shift_id, locker_id FROM public.admin_members
        WHERE library_id = $1::uuid AND seat_id IN ($2::uuid, $3::uuid) AND deleted_at IS NULL AND status = 'ACTIVE'
        FOR UPDATE`,
      [libraryId, dto.sourceSeatId, dto.targetSeatId],
    )) as Array<{ id: string; branch_id: string; seat_id: string; shift_id: string | null; locker_id: string | null }>;

    const sourceMember = occupants.find((m) => m.seat_id === dto.sourceSeatId);
    const targetMember = occupants.find((m) => m.seat_id === dto.targetSeatId);
    if (!sourceMember) {
      throw new ManagerSeatsMatrixValidationException('Source seat has no active assigned member');
    }

    const today = new Date().toISOString().slice(0, 10);
    const reason = dto.reason?.trim() || 'Seat Swap';

    await manager.query(
      `UPDATE public.manager_seat_allocation_history
          SET status = 'TRANSFERRED', occupied_till = $3::date, updated_at = NOW()
        WHERE library_id = $1::uuid AND seat_id IN ($2::uuid, $4::uuid) AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [libraryId, dto.sourceSeatId, today, dto.targetSeatId],
    );

    if (!targetMember) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE', updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid`,
        [libraryId, dto.sourceSeatId],
      );
      await manager.query(
        `UPDATE public.admin_seats SET status = 'OCCUPIED', shift_id = COALESCE($3::uuid, shift_id), updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid`,
        [libraryId, dto.targetSeatId, sourceMember.shift_id],
      );
      await manager.query(
        `UPDATE public.admin_members SET seat_id = $3::uuid, updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid`,
        [libraryId, sourceMember.id, dto.targetSeatId],
      );
      await manager.query(
        `INSERT INTO public.manager_seat_allocation_history (
          id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, 30, $9, 'ACTIVE')`,
        [randomUUID(), libraryId, targetSeat.branch_id, dto.targetSeatId, sourceMember.id, sourceMember.shift_id, sourceMember.locker_id, today, reason],
      );
    } else {
      await manager.query(
        `UPDATE public.admin_members SET seat_id = $3::uuid, updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid`,
        [libraryId, sourceMember.id, dto.targetSeatId],
      );
      await manager.query(
        `UPDATE public.admin_members SET seat_id = $3::uuid, updated_at = NOW() WHERE library_id = $1::uuid AND id = $2::uuid`,
        [libraryId, targetMember.id, dto.sourceSeatId],
      );
      await manager.query(
        `INSERT INTO public.manager_seat_allocation_history (
          id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, 30, $9, 'ACTIVE'),
                 ($10::uuid, $2::uuid, $11::uuid, $12::uuid, $13::uuid, $14::uuid, $15::uuid, $8::date, 30, $9, 'ACTIVE')`,
        [
          randomUUID(), libraryId, targetSeat.branch_id, dto.targetSeatId, sourceMember.id, sourceMember.shift_id, sourceMember.locker_id, today, reason,
          randomUUID(), sourceSeat.branch_id, dto.sourceSeatId, targetMember.id, targetMember.shift_id, targetMember.locker_id,
        ],
      );
    }

    return this.getSeatMatrixItemById(manager, libraryId, dto.targetSeatId);
  }
}
