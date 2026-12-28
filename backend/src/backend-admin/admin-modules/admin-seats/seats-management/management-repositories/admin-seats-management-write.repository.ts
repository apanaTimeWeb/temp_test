// RESPONSIBILITY: Write repository for TENANT_DB admin_seats, audit_logs, and outbox_events.
// FLOW: AdminSeatsManagementService -> AdminSeatsManagementWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SEATS_MANAGEMENT_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';
import { AdminSeatsManagementConflictException, AdminSeatsManagementTransactionFailedException } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-exceptions/admin-seats-management.exceptions.js';
import { AdminSeatsManagementMapper } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';
import type {
  AdminSeatAuditLogInput,
  AdminSeatCreateInput,
  AdminSeatDbRow,
  AdminSeatOutboxEventInput,
  AdminSeatUpdatePatch,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-types/admin-seats-management.types.js';

@Injectable()
export class AdminSeatsManagementWriteRepository {
  constructor(private readonly mapper: AdminSeatsManagementMapper) {}

  /** Inserts a physical seat inside a tenant branch with explicit enum cast. */
  async createSeat(manager: EntityManager, input: AdminSeatCreateInput): Promise<AdminSeatsManagementDomain> {
    // Enforce optional branch total_capacity limit atomically (0 = no hard cap).
    await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${input.libraryId.toLowerCase()}:SEATS`]);
    const capRows = (await manager.query(
      `SELECT COALESCE(abs.total_capacity, b.capacity, 0)::int AS total_capacity,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.deleted_at IS NULL) AS current_count
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings abs
           ON abs.library_id = b.library_id AND abs.branch_id = b.id AND abs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid AND b.id = $2::uuid AND b.deleted_at IS NULL
        LIMIT 1`,
      [input.libraryId, input.branchId],
    )) as Array<{ total_capacity: number; current_count: number }>;
    const maxCap = Number(capRows[0]?.total_capacity ?? 0);
    const currentCount = Number(capRows[0]?.current_count ?? 0);
    if (maxCap > 0 && currentCount + 1 > maxCap) {
      throw new AdminSeatsManagementConflictException(`Branch seat capacity limit (${maxCap}) reached.`);
    }
    const rows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, shift_id, status, maintenance_note, revision)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::uuid, $7::public.admin_seats_status_enum, $8, 0)
         RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                   (SELECT b.name FROM public.branches b WHERE b.id = admin_seats.branch_id AND b.library_id = admin_seats.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                   seat_code, zone_label, shift_id::text AS shift_id, status::text AS status,
                   NULL::text AS assigned_to, maintenance_note,
                   last_maintenance_date::text AS last_maintenance_date, created_at`,
        [randomUUID(), input.libraryId, input.branchId, input.seatCode, input.zoneLabel, input.shiftId, input.status, input.maintenanceNote],
      ),
    ) as AdminSeatDbRow[];

    if (!rows[0]) throw new AdminSeatsManagementTransactionFailedException();
    return this.mapper.toDomain(rows[0]);
  }

  /** Updates seat attributes scoped to libraryId and optional branchId. */
  async updateSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    patch: AdminSeatUpdatePatch,
    branchId?: string,
  ): Promise<AdminSeatsManagementDomain | null> {
    const hasZoneLabel = patch.zoneLabel !== undefined;
    const hasMaintenanceNote = patch.maintenanceNote !== undefined;
    const hasShiftId = patch.shiftId !== undefined;
    const rows = extractReturningRows(
      await manager.query(
        `UPDATE public.admin_seats
            SET seat_code = COALESCE($3, seat_code),
                zone_label = CASE WHEN $10::boolean THEN NULLIF($4, '') ELSE zone_label END,
                shift_id = CASE WHEN $12::boolean THEN $5::uuid ELSE shift_id END,
                status = COALESCE($6::public.admin_seats_status_enum, status),
                maintenance_note = CASE WHEN $11::boolean THEN NULLIF($7, '') ELSE maintenance_note END,
                last_maintenance_date = COALESCE($8::date, last_maintenance_date),
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND ($9::uuid IS NULL OR branch_id = $9::uuid) AND deleted_at IS NULL
          RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                    (SELECT b.name FROM public.branches b WHERE b.id = admin_seats.branch_id AND b.library_id = admin_seats.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                    seat_code, zone_label, shift_id::text AS shift_id, status::text AS status,
                    (SELECT m.name FROM public.admin_members m
                      WHERE m.seat_id = admin_seats.id AND m.library_id = admin_seats.library_id
                        AND m.branch_id = admin_seats.branch_id
                        AND m.status = 'ACTIVE'::public.admin_members_status_enum
                        AND m.deleted_at IS NULL
                      ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS assigned_to,
                    maintenance_note, last_maintenance_date::text AS last_maintenance_date, created_at`,
        [
          libraryId, seatId, patch.seatCode ?? null, patch.zoneLabel ?? null, patch.shiftId ?? null,
          patch.status ?? null, patch.maintenanceNote ?? null, patch.lastMaintenanceDate ?? null, branchId ?? null,
          hasZoneLabel, hasMaintenanceNote, hasShiftId,
        ],
      ),
    ) as AdminSeatDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /** Soft-deletes a seat scoped to libraryId and optional branchId. */
  async softDeleteSeat(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<boolean> {
    const rows = extractReturningRows(
      await manager.query(
        `UPDATE public.admin_seats
            SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
          RETURNING id::text AS id`,
        [libraryId, seatId, branchId ?? null],
      ),
    ) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  async writeAuditLog(manager: EntityManager, input: AdminSeatAuditLogInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs (
         id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, old_value, new_value
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9::jsonb, $10::jsonb)`,
      [
        randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
        input.resourceType, input.resourceId, input.requestId,
        input.oldValue ? JSON.stringify(input.oldValue) : null,
        JSON.stringify(input.newValue),
      ],
    );
  }

  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  async writeOutboxEvent(manager: EntityManager, input: AdminSeatOutboxEventInput): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SEATS_MANAGEMENT_EVENT_SCHEMA_VERSION],
    );
  }
}
