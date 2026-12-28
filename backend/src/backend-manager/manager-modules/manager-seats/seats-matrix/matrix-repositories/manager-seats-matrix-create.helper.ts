// RESPONSIBILITY: Transactional seat creation helper with branch resolution, duplicate check & audit/outbox.
// FLOW: ManagerSeatsMatrixRepository.createSeat -> manager-seats-matrix-create.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_SEATS_MATRIX_EVENTS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixNotFoundException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import {
  recordSeatMatrixAuditAndOutbox,
  resolveTenantBusinessDate,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-audit.helper.js';
import {
  assertBranchBelongsToLibrary,
  sanitizeMatText,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { CreateManagerMatrixSeatDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import type { ManagerSeatsMatrixActorContext } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

export async function executeCreateSeatTx(
  manager: EntityManager,
  libraryId: string,
  dto: CreateManagerMatrixSeatDto,
  scopedBranchId: string | undefined,
  actor: ManagerSeatsMatrixActorContext,
): Promise<{ seatId: string; businessDate: string }> {
  let branchId = scopedBranchId ?? null;
  if (branchId) {
    await assertBranchBelongsToLibrary(manager, libraryId, branchId);
  } else {
    const settingsRows = (await manager.query(
      `SELECT branch_id FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branch_id: string }>;
    branchId = settingsRows[0]?.branch_id ?? null;
  }
  if (!branchId) {
    const branchRows = (await manager.query(
      `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    branchId = branchRows[0]?.id ?? null;
  }
  if (!branchId) throw new ManagerSeatsMatrixNotFoundException('No active branch found for seat creation');

  const seatCode = (sanitizeMatText(dto.seatCode, 32) ?? '').toUpperCase();
  if (!seatCode) throw new ManagerSeatsMatrixValidationException('Valid seatCode is required');
  const dup = (await manager.query(
    `SELECT id FROM public.admin_seats WHERE library_id = $1::uuid AND branch_id = $2::uuid AND UPPER(seat_code) = $3 AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, seatCode],
  )) as Array<{ id: string }>;
  if (dup[0]) throw new ManagerSeatsMatrixConflictException(`Seat ${seatCode} already exists`);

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
    throw new ManagerSeatsMatrixConflictException(`Branch seat capacity limit (${maxCap}) reached.`);
  }

  const seatId = randomUUID();
  const status = dto.status ?? 'FREE';
  // OPS-09: Reject direct OCCUPIED seat creation even at repository layer.
  if (String(status).toUpperCase() === 'OCCUPIED') {
    throw new ManagerSeatsMatrixValidationException('New seats cannot be created directly as OCCUPIED; allocate a member instead.');
  }
  const wing = sanitizeMatText(dto.wing, 64) ?? null;
  const socketAvailable = dto.socketAvailable === true;
  const businessDate = await resolveTenantBusinessDate(manager, libraryId);
  await manager.query(
    `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, status, socket_available) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::public.admin_seats_status_enum, $7::boolean)`,
    [seatId, libraryId, branchId, seatCode, wing, status, socketAvailable],
  );
  await recordSeatMatrixAuditAndOutbox(manager, {
    actor, libraryId, operation: 'SEAT_CREATED', resourceId: seatId, detail: `Created seat ${seatCode}`,
    oldValue: {}, newValue: { seatCode, branchId, wing, status, socketAvailable },
    outboxEvents: [{ eventType: MANAGER_SEATS_MATRIX_EVENTS.SEAT_CREATED, aggregateId: seatId, payload: { seatId, seatCode, branchId, status } }],
  });
  return { seatId, businessDate };
}
