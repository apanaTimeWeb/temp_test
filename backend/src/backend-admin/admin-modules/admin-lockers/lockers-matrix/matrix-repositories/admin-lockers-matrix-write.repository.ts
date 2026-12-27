// RESPONSIBILITY: Parameterized write SQL queries for admin_lockers, audit_logs, and outbox_events.
// FLOW: AdminLockersMatrixRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_LOCKERS_MATRIX_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';
import {
  AdminLockersMatrixConflictException,
  AdminLockersMatrixTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapLockerRow } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import type {
  LockerAuditLogInput,
  LockerOutboxEventInput,
  LockerSqlRow,
  LockerUpdatePatch,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-types/admin-lockers-matrix.types.js';

export const RETURNING_LOCKER_COLS = `
  id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  (SELECT b.name FROM public.branches b WHERE b.id = public.admin_lockers.branch_id AND b.library_id = public.admin_lockers.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  locker_code, status::text AS status,
  allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
  allotted_member_id::text AS allotted_member_id,
  (SELECT m.name FROM public.admin_members m WHERE m.id = public.admin_lockers.allotted_member_id AND m.library_id = public.admin_lockers.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
  (SELECT m.member_code FROM public.admin_members m WHERE m.id = public.admin_lockers.allotted_member_id AND m.library_id = public.admin_lockers.library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
  (SELECT m.phone FROM public.admin_members m WHERE m.id = public.admin_lockers.allotted_member_id AND m.library_id = public.admin_lockers.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
  allotted_date::text AS allotted_date, expiry_date::text AS expiry_date, key_number, seat_number, lost_key_reported,
  lost_key_fine_minor::text AS lost_key_fine_minor`;

export async function insertLockerRecord(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  lockerCode: string,
): Promise<AdminLockersMatrixDomain> {
  await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${libraryId.toLowerCase()}:LOCKERS`]);
  const capRows = (await manager.query(
    `SELECT COALESCE(locker_capacity, 0)::int AS locker_capacity,
            (SELECT COUNT(*)::int FROM public.admin_lockers l WHERE l.library_id = $1::uuid AND l.branch_id = $2::uuid AND l.deleted_at IS NULL) AS current_count
       FROM public.admin_branch_settings
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ locker_capacity: number; current_count: number }>;
  const maxCap = Number(capRows[0]?.locker_capacity ?? 0);
  const currentCount = Number(capRows[0]?.current_count ?? 0);
  if (maxCap > 0 && currentCount + 1 > maxCap) {
    throw new AdminLockersMatrixConflictException(`Branch locker capacity limit (${maxCap}) reached.`);
  }
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'FREE'::public.admin_lockers_status_enum, 0)
       RETURNING ${RETURNING_LOCKER_COLS}`,
      [randomUUID(), libraryId, branchId, lockerCode],
    ),
  ) as LockerSqlRow[];
  if (!rows[0]) throw new AdminLockersMatrixTransactionFailedException();
  return mapLockerRow(rows[0]);
}

export async function hasActiveMemberLocker(
  manager: EntityManager,
  libraryId: string,
  excludeLockerId: string,
  memberId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_lockers
      WHERE library_id = $1::uuid AND id <> $2::uuid AND allotted_member_id = $3::uuid
        AND status::text = 'OCCUPIED' AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, excludeLockerId, memberId],
  )) as Array<{ id: string }>;
  return rows.length > 0;
}

export async function updateLockerRecord(
  manager: EntityManager,
  libraryId: string,
  lockerId: string,
  patch: LockerUpdatePatch,
  branchId?: string,
): Promise<AdminLockersMatrixDomain | null> {
  const clearAllotment = patch.status === 'FREE';
  const occupyGuard = patch.status === 'OCCUPIED'
    ? ` AND status::text <> 'OCCUPIED' AND allotted_member_id IS NULL`
    : patch.status === 'MAINTENANCE'
      ? ` AND status::text <> 'OCCUPIED'`
      : '';
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_lockers
          SET status = COALESCE($3::public.admin_lockers_status_enum, status),
              allotted_member_id = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($4::uuid, allotted_member_id) END,
              allotted_by_staff_id = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($14::uuid, allotted_by_staff_id) END,
              allotted_by_manager = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($5, allotted_by_manager) END,
              allotted_date = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($6::date, allotted_date) END,
              expiry_date = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($7::date, expiry_date) END,
              key_number = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($10, key_number) END,
              seat_number = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($11, seat_number) END,
              lost_key_reported = CASE WHEN $12::boolean IS NOT NULL THEN $12::boolean WHEN $9::boolean THEN lost_key_reported ELSE lost_key_reported END,
              lost_key_fine_minor = CASE WHEN $13::bigint IS NOT NULL THEN $13::bigint WHEN $9::boolean THEN lost_key_fine_minor ELSE lost_key_fine_minor END,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($8::uuid IS NULL OR branch_id = $8::uuid) AND deleted_at IS NULL${occupyGuard}
        RETURNING ${RETURNING_LOCKER_COLS}`,
      [
        libraryId,
        lockerId,
        patch.status ?? null,
        patch.allottedMemberId ?? null,
        patch.allottedByManager ?? null,
        patch.allottedDate ?? null,
        patch.expiryDate ?? null,
        branchId ?? null,
        clearAllotment,
        patch.keyNumber ?? null,
        patch.seatNumber ?? null,
        patch.lostKeyReported ?? null,
        patch.lostKeyFineMinor !== undefined ? String(patch.lostKeyFineMinor) : null,
        patch.allottedByStaffId ?? null,
      ],
    ),
  ) as LockerSqlRow[];
  const updated = rows[0];
  if (!updated) return null;

  if (clearAllotment) {
    await manager.query(
      `UPDATE public.admin_members
          SET locker_id = NULL, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND locker_id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL`,
      [libraryId, lockerId, branchId ?? updated.branch_id ?? null],
    );
  } else if (patch.status === 'OCCUPIED' && updated.allotted_member_id) {
    await manager.query(
      `UPDATE public.admin_members
          SET locker_id = $3::uuid, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($4::uuid IS NULL OR branch_id = $4::uuid) AND deleted_at IS NULL`,
      [libraryId, updated.allotted_member_id, lockerId, branchId ?? updated.branch_id ?? null],
    );
  }

  return mapLockerRow(updated);
}

export async function softDeleteLockerRecord(
  manager: EntityManager,
  libraryId: string,
  lockerId: string,
  branchId?: string,
): Promise<boolean> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_lockers
          SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP, revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND status::text <> 'OCCUPIED' AND allotted_member_id IS NULL
          AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [libraryId, lockerId, branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function insertLockerAuditLog(manager: EntityManager, input: LockerAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9::jsonb, $10::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceType, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertLockerOutboxEvent(manager: EntityManager, input: LockerOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_LOCKERS_MATRIX_EVENT_SCHEMA_VERSION],
  );
}
