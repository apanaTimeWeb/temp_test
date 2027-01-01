// RESPONSIBILITY: Write repository for TENANT_DB admin_shifts, audit_logs, and outbox_events (Rule 7, 99).
// FLOW: AdminShiftsManagementService -> AdminShiftsManagementWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SHIFTS_MANAGEMENT_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import { AdminShiftsManagementTransactionFailedException } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-exceptions/admin-shifts-management.exceptions.js';
import {
  AdminShiftsManagementMapper,
  type AdminShiftDbRow,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';
import type {
  AdminShiftsManagementAuditInput,
  AdminShiftsManagementOutboxInput,
  CreateShiftInput,
  UpdateShiftPatchInput,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-types/admin-shifts-management.types.js';

const SHIFT_RETURNING = `id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  (SELECT b.name FROM public.branches b WHERE b.id = admin_shifts.branch_id AND b.library_id = admin_shifts.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  name, start_time, end_time,
  monthly_price_minor::text AS monthly_fee_minor, currency, capacity,
  (SELECT COUNT(*)::int FROM public.admin_members m
    WHERE (m.shift_id = admin_shifts.id OR admin_shifts.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
      AND m.library_id = admin_shifts.library_id AND m.branch_id = admin_shifts.branch_id
      AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.deleted_at IS NULL) AS occupancy,
  CASE WHEN active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, created_at`;

@Injectable()
export class AdminShiftsManagementWriteRepository {
  constructor(private readonly mapper: AdminShiftsManagementMapper) {}

  /** [Scope: TENANT_DB] Creates a new shift in a branch. */
  async createShift(manager: EntityManager, input: CreateShiftInput): Promise<AdminShiftsManagementDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_shifts
        (id, library_id, branch_id, name, start_time, end_time, monthly_price_minor, currency, capacity, active, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7::bigint, $8, $9, true, 0)
       RETURNING ${SHIFT_RETURNING}`,
      [
        randomUUID(), input.libraryId, input.branchId, input.name, input.startTime,
        input.endTime, String(input.monthlyFeeMinor), input.currency, input.capacity,
      ],
    )) as AdminShiftDbRow[];
    if (!rows[0]) throw new AdminShiftsManagementTransactionFailedException();
    return this.mapper.toDomain(rows[0]);
  }

  /** [Scope: TENANT_DB] Updates an existing shift scoped to libraryId and optional branchId. */
  async updateShift(
    manager: EntityManager,
    libraryId: string,
    shiftId: string,
    patch: UpdateShiftPatchInput,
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
       RETURNING ${SHIFT_RETURNING}`,
      [
        libraryId, shiftId, patch.name ?? null, patch.startTime ?? null, patch.endTime ?? null,
        patch.monthlyFeeMinor !== undefined ? String(patch.monthlyFeeMinor) : null,
        patch.capacity ?? null, patch.status !== undefined ? patch.status === 'ACTIVE' : null, branchId ?? null,
      ],
    )) as AdminShiftDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Soft-deletes a shift scoped to libraryId and optional branchId. */
  async softDeleteShift(manager: EntityManager, libraryId: string, shiftId: string, branchId?: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_shifts
       SET deleted_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, shiftId, branchId ?? null],
    )) as Array<{ id: string }>;
    if (!rows[0]) return false;
    await manager.query(
      `UPDATE public.admin_seats SET shift_id = NULL, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND shift_id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, shiftId],
    );
    await manager.query(
      `UPDATE public.admin_members SET shift_id = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND shift_id = $2::uuid
         AND status <> 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL`,
      [libraryId, shiftId],
    );
    return true;
  }

  /** Writes an audit log record in public.audit_logs within the active transaction. */
  async writeAuditLog(manager: EntityManager, input: AdminShiftsManagementAuditInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, old_value, new_value)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'SHIFT', $6, $7::uuid, $8, $9::jsonb, $10::jsonb)`,
      [
        randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
        input.resourceId, input.requestId, input.reason,
        input.oldValue ? JSON.stringify(input.oldValue) : null,
        input.newValue ? JSON.stringify(input.newValue) : null,
      ],
    );
  }

  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  async writeOutboxEvent(manager: EntityManager, input: AdminShiftsManagementOutboxInput): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SHIFTS_MANAGEMENT_OUTBOX_SCHEMA_VERSION],
    );
  }
}
