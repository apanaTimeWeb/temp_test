// RESPONSIBILITY: Write repository for TENANT_DB admin_seats (Rule 7, 99).
// FLOW: AdminSeatsManagementService -> AdminSeatsManagementWriteRepository -> PostgreSQL (admin_seats)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminSeatsManagementMapper,
  type AdminSeatDbRow,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';

@Injectable()
export class AdminSeatsManagementWriteRepository {
  constructor(private readonly mapper: AdminSeatsManagementMapper) {}

  /**
   * [Scope: TENANT_DB] Creates a seat inside a branch.
   */
  async createSeat(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      seatCode: string;
      zoneLabel: string | null;
      shiftId: string | null;
      status: string;
      maintenanceNote: string | null;
    },
  ): Promise<AdminSeatsManagementDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, shift_id, status, maintenance_note, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::uuid, $7, $8, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = admin_seats.branch_id AND b.library_id = admin_seats.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 seat_code, zone_label, shift_id::text AS shift_id, status,
                 NULL::text AS assigned_to, maintenance_note,
                 last_maintenance_date::text AS last_maintenance_date, created_at`,
      [randomUUID(), input.libraryId, input.branchId, input.seatCode, input.zoneLabel, input.shiftId, input.status, input.maintenanceNote],
    )) as AdminSeatDbRow[];

    if (!rows[0]) throw new InternalServerErrorException('SEAT_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates seat attributes scoped to libraryId.
   */
  async updateSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    patch: {
      seatCode?: string;
      zoneLabel?: string;
      shiftId?: string;
      status?: string;
      maintenanceNote?: string;
      lastMaintenanceDate?: string;
    },
    branchId?: string,
  ): Promise<AdminSeatsManagementDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_seats
       SET seat_code = COALESCE($3, seat_code),
           zone_label = COALESCE($4, zone_label),
           shift_id = COALESCE($5::uuid, shift_id),
           status = COALESCE($6, status),
           maintenance_note = COALESCE($7, maintenance_note),
           last_maintenance_date = COALESCE($8::date, last_maintenance_date),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($9::uuid IS NULL OR branch_id = $9::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = admin_seats.branch_id AND b.library_id = admin_seats.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 seat_code, zone_label, shift_id::text AS shift_id, status,
                 (SELECT m.name FROM public.admin_members m WHERE m.seat_id = admin_seats.id AND m.library_id = admin_seats.library_id AND m.branch_id = admin_seats.branch_id AND UPPER(m.status::text) IN ('ACTIVE', 'EXPIRING') AND m.deleted_at IS NULL ORDER BY m.created_at DESC LIMIT 1) AS assigned_to,
                 maintenance_note, last_maintenance_date::text AS last_maintenance_date, created_at`,
      [
        libraryId,
        seatId,
        patch.seatCode ?? null,
        patch.zoneLabel ?? null,
        patch.shiftId ?? null,
        patch.status ?? null,
        patch.maintenanceNote ?? null,
        patch.lastMaintenanceDate ?? null,
        branchId ?? null,
      ],
    )) as AdminSeatDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes a seat scoped to libraryId.
   */
  async softDeleteSeat(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_seats
       SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, seatId, branchId ?? null],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
