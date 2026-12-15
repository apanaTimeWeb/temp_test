// RESPONSIBILITY: Parameterized SQL repository for manager seats matrix, allocations, and seat transfer/release.
// FLOW: ManagerSeatsMatrixService -> ManagerSeatsMatrixRepository -> PostgreSQL (admin_seats, admin_members, manager_seat_allocation_history)

import { Injectable } from '@nestjs/common';

import { ManagerSeatsMatrixNotFoundException } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import { ManagerSeatsMatrixRepositoryBase } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatMatrixItemDomain } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';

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
}
