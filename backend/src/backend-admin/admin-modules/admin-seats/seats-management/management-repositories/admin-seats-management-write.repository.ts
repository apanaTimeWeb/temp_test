// RESPONSIBILITY: Write repository for TENANT_DB admin_seats (Rule 7, 99).
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { AdminSeatsManagementDomain } from '../management-domain/admin-seats-management.domain.ts';
import {
  AdminSeatsManagementMapper,
  type AdminSeatDbRow,
} from '../management-mappers/admin-seats-management.mapper.ts';

@Injectable()
export class AdminSeatsManagementWriteRepository {
  constructor(private readonly mapper: AdminSeatsManagementMapper) {}

  /**
   * [Scope: TENANT_DB] Creates a seat inside a branch.
   */
  async createSeat(
    manager: EntityManager,
    input: { gymId: string; branchId: string; seatCode: string; floorLabel: string; seatType: string },
  ): Promise<AdminSeatsManagementDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_seats (id, gym_id, branch_id, seat_code, floor_label, seat_type, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, 'WORKING', 0)
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, seat_code, floor_label,
                 seat_type, status, last_maintenance_date::text AS last_maintenance_date, created_at`,
      [randomUUID(), input.gymId, input.branchId, input.seatCode, input.floorLabel, input.seatType],
    )) as AdminSeatDbRow[];

    if (!rows[0]) throw new Error('SEAT_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates seat attributes scoped to gymId.
   */
  async updateSeat(
    manager: EntityManager,
    gymId: string,
    seatId: string,
    patch: { seatCode?: string; floorLabel?: string; seatType?: string; status?: string; lastMaintenanceDate?: string },
  ): Promise<AdminSeatsManagementDomain | null> {
    const rows = (await manager.query(
      `UPDATE public.admin_seats
       SET seat_code = COALESCE($3, seat_code),
           floor_label = COALESCE($4, floor_label),
           seat_type = COALESCE($5, seat_type),
           status = COALESCE($6, status),
           last_maintenance_date = COALESCE($7::date, last_maintenance_date),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, seat_code, floor_label,
                 seat_type, status, last_maintenance_date::text AS last_maintenance_date, created_at`,
      [
        gymId,
        seatId,
        patch.seatCode ?? null,
        patch.floorLabel ?? null,
        patch.seatType ?? null,
        patch.status ?? null,
        patch.lastMaintenanceDate ?? null,
      ],
    )) as AdminSeatDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes a seat scoped to gymId.
   */
  async softDeleteSeat(manager: EntityManager, gymId: string, seatId: string): Promise<boolean> {
    const rows = (await manager.query(
      `UPDATE public.admin_seats
       SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [gymId, seatId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
