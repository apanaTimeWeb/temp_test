// RESPONSIBILITY: Parameterized SQL repository for manager seats matrix, allocations, and seat transfer/release.
// FLOW: ManagerSeatsMatrixService -> ManagerSeatsMatrixRepository -> PostgreSQL (admin_seats, admin_members, manager_seat_allocation_history)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixNotFoundException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import { ManagerSeatsMatrixRepositoryBase } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerAllocationStatus,
  ManagerSeatMatrixItemDomain,
  ManagerSeatMatrixStatus,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type { AllocateManagerSeatDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';

interface SeatMatrixRow {
  uuid: string;
  seat_code: string;
  status: string;
  zone_label: string | null;
  student_name: string | null;
  student_gender: string | null;
  smart_id: string | null;
  shift_name: string | null;
  expiry_date: string | null;
  is_expiring: boolean;
}

interface AllocationRow {
  id: string;
  student_name: string;
  smart_id: string;
  seat_no: string;
  shift_name: string;
  locker_no: string | null;
  valid_from: string;
  valid_till: string | null;
  days_left: number;
  member_status: string;
}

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
      `UPDATE public.admin_seats SET status = 'AVAILABLE', updated_at = NOW()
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

    const matrix = await this.getSeatMatrix(manager, libraryId, { branchId: seat.branch_id });
    const item = matrix.find((s) => s.uuid === seatId);
    if (!item) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    return item;
  }
}
