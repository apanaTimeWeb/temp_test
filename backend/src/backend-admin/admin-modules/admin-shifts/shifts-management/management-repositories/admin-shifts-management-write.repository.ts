// RESPONSIBILITY: Write repository for TENANT_DB admin_shifts (Rule 7, 99).
// FLOW: AdminShiftsManagementService -> AdminShiftsManagementWriteRepository -> PostgreSQL (admin_shifts)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminShiftsManagementMapper,
  type AdminShiftDbRow,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

@Injectable()
export class AdminShiftsManagementWriteRepository {
  constructor(private readonly mapper: AdminShiftsManagementMapper) {}

  /**
   * [Scope: TENANT_DB] Creates a new shift in a branch.
   */
  async createShift(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      name: string;
      startTime: string;
      endTime: string;
      monthlyFeeMinor: number;
      currency: string;
      capacity: number;
    },
  ): Promise<AdminShiftsManagementDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_shifts
        (id, library_id, branch_id, name, start_time, end_time, monthly_price_minor, currency, capacity, active, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7::bigint, $8, $9, true, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, start_time, end_time,
                 monthly_price_minor::text AS monthly_fee_minor, currency, capacity,
                 CASE WHEN active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        input.name,
        input.startTime,
        input.endTime,
        String(input.monthlyFeeMinor),
        input.currency,
        input.capacity,
      ],
    )) as AdminShiftDbRow[];

    if (!rows[0]) throw new InternalServerErrorException('SHIFT_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates an existing shift scoped to libraryId.
   */
  async updateShift(
    manager: EntityManager,
    libraryId: string,
    shiftId: string,
    patch: {
      name?: string;
      startTime?: string;
      endTime?: string;
      monthlyFeeMinor?: number;
      capacity?: number;
      status?: string;
    },
    branchId?: string,
  ): Promise<AdminShiftsManagementDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_shifts
       SET name = COALESCE($3, name),
           start_time = COALESCE($4, start_time),
           end_time = COALESCE($5, end_time),
           monthly_price_minor = COALESCE($6::bigint, monthly_price_minor),
           capacity = COALESCE($7::int, capacity),
           active = COALESCE($8::boolean, active),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($9::uuid IS NULL OR branch_id = $9::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, start_time, end_time,
                 monthly_price_minor::text AS monthly_fee_minor, currency, capacity,
                 CASE WHEN active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, created_at`,
      [
        libraryId,
        shiftId,
        patch.name ?? null,
        patch.startTime ?? null,
        patch.endTime ?? null,
        patch.monthlyFeeMinor !== undefined ? String(patch.monthlyFeeMinor) : null,
        patch.capacity ?? null,
        patch.status !== undefined ? patch.status === 'ACTIVE' : null,
        branchId ?? null,
      ],
    )) as AdminShiftDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes a shift scoped to libraryId.
   */
  async softDeleteShift(manager: EntityManager, libraryId: string, shiftId: string, branchId?: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_shifts
       SET deleted_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, shiftId, branchId ?? null],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
