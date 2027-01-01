// RESPONSIBILITY: Parameterized write SQL for seat creation, status, vacate, shift, audit_logs, and outbox_events.
// FLOW: AdminSeatsMatrixRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SEATS_MATRIX_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import { AdminSeatsMatrixConflictException, AdminSeatsMatrixQueryFailedException, AdminSeatsMatrixValidationException } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';
import { closeActiveMatrixHistoryBySeatTx } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-history.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  MatrixAuditLogInput,
  MatrixOutboxEventInput,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-types/admin-seats-matrix.types.js';

export async function updateMatrixSeatStatus(manager: EntityManager, libraryId: string, seatId: string, status: string, branchId?: string): Promise<boolean> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_seats
          SET status = $3::public.admin_seats_status_enum, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($4::uuid IS NULL OR branch_id = $4::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [libraryId, seatId, status, branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function vacateMatrixSeatRecord(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<boolean> {
  const seatRows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_seats
          SET status = CASE
                WHEN status IN ('MAINTENANCE'::public.admin_seats_status_enum, 'BROKEN'::public.admin_seats_status_enum) THEN status
                ELSE 'FREE'::public.admin_seats_status_enum
              END,
              revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id::text AS id, branch_id::text AS branch_id`,
      [libraryId, seatId, branchId ?? null],
    ),
  ) as Array<{ id: string; branch_id: string }>;
  if (!seatRows[0]) return false;

  // OPS-09: Clear seat_id for PENDING/SUSPENDED/EXPIRED occupants as well as ACTIVE.
  await manager.query(
    `UPDATE public.admin_members SET seat_id = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND branch_id = $3::uuid AND seat_id = $2::uuid
        AND status::text IN ('ACTIVE', 'PENDING', 'SUSPENDED', 'EXPIRED') AND deleted_at IS NULL`,
    [libraryId, seatId, seatRows[0].branch_id],
  );
  await closeActiveMatrixHistoryBySeatTx(manager, libraryId, seatRows[0].branch_id, seatId);
  return true;
}

export async function updateMatrixSeatShiftRecord(
  manager: EntityManager,
  libraryId: string,
  seatId: string,
  seatBranchId: string,
  shiftName: string,
  shiftId?: string,
): Promise<{ id: string; shiftId: string | null; shiftName: string }> {
  let resolvedShiftId: string | null = shiftId ?? null;
  let resolvedShiftName = shiftName.trim();
  if (resolvedShiftId) {
    const shRows = (await manager.query(
      `SELECT id::text AS id, name FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND active = true AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, seatBranchId, resolvedShiftId],
    )) as Array<{ id: string; name: string }>;
    if (!shRows[0]) {
      throw new AdminSeatsMatrixValidationException('Selected shift not found or inactive in this branch');
    }
    resolvedShiftId = shRows[0].id;
    resolvedShiftName = shRows[0].name;
  } else {
    const shRows = (await manager.query(
      `SELECT id::text AS id, name FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(name) = LOWER($3) AND active = true AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, seatBranchId, resolvedShiftName],
    )) as Array<{ id: string; name: string }>;
    if (!shRows[0]) {
      throw new AdminSeatsMatrixValidationException(`Shift '${resolvedShiftName}' not found in this branch`);
    }
    resolvedShiftId = shRows[0].id;
    resolvedShiftName = shRows[0].name;
  }
  const activeOccupants = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid
        AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL`,
    [libraryId, seatBranchId, seatId],
  )) as Array<{ id: string }>;
  await manager.query(
    `UPDATE public.admin_seats SET shift_id = $3::uuid, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, seatId, resolvedShiftId],
  );
  if (activeOccupants.length === 1) {
    await manager.query(
      `UPDATE public.admin_members SET shift_id = $3::uuid, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid
          AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL`,
      [libraryId, activeOccupants[0]!.id, resolvedShiftId, seatBranchId],
    );
  }
  return { id: seatId, shiftId: resolvedShiftId, shiftName: resolvedShiftName };
}

export async function insertMatrixSeatRecord(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  seatCode: string,
  zoneLabel: string | null,
  status = 'FREE',
): Promise<{ id: string; libraryId: string; branchId: string; seatCode: string; zoneLabel: string | null; status: string }> {
  // Enforce optional branch total_capacity limit atomically (0 = no hard cap).
  await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${libraryId.toLowerCase()}:SEATS`]);
  const capRows = (await manager.query(
    `SELECT COALESCE(abs.total_capacity, b.capacity, 0)::int AS total_capacity,
            (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.deleted_at IS NULL) AS current_count
       FROM public.branches b
       LEFT JOIN public.admin_branch_settings abs
         ON abs.library_id = b.library_id AND abs.branch_id = b.id AND abs.deleted_at IS NULL
      WHERE b.library_id = $1::uuid AND b.id = $2::uuid AND b.deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ total_capacity: number; current_count: number }>;
  const maxCap = Number(capRows[0]?.total_capacity ?? 0);
  const currentCount = Number(capRows[0]?.current_count ?? 0);
  if (maxCap > 0 && currentCount + 1 > maxCap) {
    throw new AdminSeatsMatrixConflictException(`Branch seat capacity limit (${maxCap}) reached.`);
  }
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::public.admin_seats_status_enum, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, seat_code, zone_label, status::text AS status`,
      [randomUUID(), libraryId, branchId, seatCode, zoneLabel, status],
    ),
  ) as Array<{ id: string; library_id: string; branch_id: string; seat_code: string; zone_label: string | null; status: string }>;
  const row = rows[0];
  if (!row) throw new AdminSeatsMatrixQueryFailedException();
  return { id: row.id, libraryId: row.library_id, branchId: row.branch_id, seatCode: row.seat_code, zoneLabel: row.zone_label, status: row.status };
}

export async function insertMatrixAuditLog(manager: EntityManager, input: MatrixAuditLogInput): Promise<void> {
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

export async function insertMatrixOutboxEvent(manager: EntityManager, input: MatrixOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SEATS_MATRIX_EVENT_SCHEMA_VERSION],
  );
}
