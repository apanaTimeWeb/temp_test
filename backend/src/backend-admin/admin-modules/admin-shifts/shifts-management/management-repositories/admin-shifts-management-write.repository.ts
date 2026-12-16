// RESPONSIBILITY: Write repository for TENANT_DB admin_shifts (Rule 7, 99).
// FLOW: AdminShiftsManagementService -> AdminShiftsManagementWriteRepository -> PostgreSQL (admin_shifts)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { ADMIN_SHIFTS_MANAGEMENT_EVENTS } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management-events.constants.js';

import {
  AdminShiftsManagementMapper,
  type AdminShiftDbRow,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

@Injectable()
export class AdminShiftsManagementWriteRepository {
  constructor(private readonly mapper: AdminShiftsManagementMapper) {}

  private async insertAuditLog(
    manager: EntityManager,
    entry: {
      libraryId: string;
      actorId?: string;
      operation: string;
      resourceId: string;
      reason: string;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, library_id)
       VALUES ($1::uuid, $2::uuid, $3, NOW(), 'SUCCESS', 'SHIFT', $4, $5::uuid, $6, $7::uuid)`,
      [
        randomUUID(),
        entry.actorId ?? null,
        entry.operation,
        entry.resourceId,
        randomUUID(),
        entry.reason,
        entry.libraryId,
      ],
    );
  }

  /**
   * [Scope: TENANT_DB] Creates a new shift in a branch and records an audit event.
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
      actorId?: string;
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
    const created = this.mapper.toDomain(rows[0]);
    await this.insertAuditLog(manager, {
      libraryId: input.libraryId,
      actorId: input.actorId,
      operation: ADMIN_SHIFTS_MANAGEMENT_EVENTS.CREATED,
      resourceId: created.id,
      reason: `Created shift ${created.name} (${created.startTime}-${created.endTime}, capacity=${created.capacity})`,
    });
    return created;
  }

  /**
   * [Scope: TENANT_DB] Updates an existing shift scoped to libraryId and records an audit event.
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
    actorId?: string,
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

    if (!rows[0]) return null;
    const updated = this.mapper.toDomain(rows[0]);
    await this.insertAuditLog(manager, {
      libraryId,
      actorId,
      operation: ADMIN_SHIFTS_MANAGEMENT_EVENTS.UPDATED,
      resourceId: updated.id,
      reason: `Updated shift ${updated.name} (status=${updated.status}, capacity=${updated.capacity})`,
    });
    return updated;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes a shift scoped to libraryId and records an audit event.
   */
  async softDeleteShift(
    manager: EntityManager,
    libraryId: string,
    shiftId: string,
    branchId?: string,
    actorId?: string,
  ): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_shifts
       SET deleted_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, shiftId, branchId ?? null],
    )) as Array<{ id: string }>;
    if (!rows[0]) return false;
    await this.insertAuditLog(manager, {
      libraryId,
      actorId,
      operation: ADMIN_SHIFTS_MANAGEMENT_EVENTS.DELETED,
      resourceId: shiftId,
      reason: `Soft-deleted shift ${shiftId}`,
    });
    return true;
  }
}
