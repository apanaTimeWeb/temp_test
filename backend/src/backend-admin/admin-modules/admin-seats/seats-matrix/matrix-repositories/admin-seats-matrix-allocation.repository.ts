// RESPONSIBILITY: Transactional seat allocation SQL with atomic FREE locker claim and tenant-tz dates.
// FLOW: AdminSeatsMatrixRepository -> allocation.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import { AdminSeatsMatrixConflictException, AdminSeatsMatrixValidationException } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';
import {
  assertMatrixMemberNotBlacklisted,
  closeActiveMatrixHistoryByMemberTx,
  insertActiveMatrixHistoryTx,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-history.helper.js';

import { assertMatrixSeatShiftAvailable } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-overlap.helper.js';

import type { EntityManager } from 'typeorm';
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import type {
  MatrixAllocateInput,
  MatrixSeatLockRow,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-types/admin-seats-matrix.types.js';

export async function allocateMatrixSeatRecord(
  manager: EntityManager,
  libraryId: string,
  seat: MatrixSeatLockRow,
  input: MatrixAllocateInput,
  quotaPolicy?: CoreQuotaPolicyService,
): Promise<{ id: string; status: string; memberId: string }> {
  if (seat.status === 'MAINTENANCE' || seat.status === 'BROKEN') {
    throw new AdminSeatsMatrixConflictException('Seat is under maintenance and cannot be allocated');
  }

  let resolvedShiftId: string | null = input.shiftId ?? null;
  if (resolvedShiftId) {
    const validShRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND active = true AND deleted_at IS NULL LIMIT 1`,
      [libraryId, seat.branch_id, resolvedShiftId],
    )) as Array<{ id: string }>;
    if (!validShRows[0]) throw new AdminSeatsMatrixValidationException('Selected shift not found or inactive in this branch');
    resolvedShiftId = validShRows[0].id;
  } else if (input.shiftName?.trim()) {
    const shRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(name) = LOWER($3) AND active = true AND deleted_at IS NULL LIMIT 1`,
      [libraryId, seat.branch_id, input.shiftName.trim()],
    )) as Array<{ id: string }>;
    if (!shRows[0]) throw new AdminSeatsMatrixValidationException(`Shift '${input.shiftName.trim()}' not found in this branch`);
    resolvedShiftId = shRows[0].id;
  }

  let resolvedPlanId: string | null = input.planId ?? null;
  let resolvedPlanMeta: { name?: string | null; applicable_shift_ids?: unknown; shift_selection_mode?: string | null } | null = null;
  if (resolvedPlanId) {
    const plRows = (await manager.query(
      `SELECT id::text AS id, name, applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND status = 'ACTIVE'::public.admin_membership_plans_status_enum AND deleted_at IS NULL LIMIT 1`,
      [libraryId, resolvedPlanId],
    )) as Array<{ id: string; name?: string | null; applicable_shift_ids?: unknown; shift_selection_mode?: string | null }>;
    if (!plRows[0]) throw new AdminSeatsMatrixValidationException('Selected plan not found or inactive');
    resolvedPlanMeta = plRows[0];
  } else if (input.planName?.trim()) {
    const plRows = (await manager.query(
      `SELECT id::text AS id, name, applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND LOWER(name) = LOWER($2) AND status = 'ACTIVE'::public.admin_membership_plans_status_enum AND deleted_at IS NULL LIMIT 1`,
      [libraryId, input.planName.trim()],
    )) as Array<{ id: string; name?: string | null; applicable_shift_ids?: unknown; shift_selection_mode?: string | null }>;
    if (!plRows[0]) throw new AdminSeatsMatrixValidationException(`Plan '${input.planName.trim()}' not found or inactive`);
    resolvedPlanId = plRows[0].id;
    resolvedPlanMeta = plRows[0];
  }
  if (resolvedPlanMeta) {
    const bound = Array.isArray(resolvedPlanMeta.applicable_shift_ids)
      ? resolvedPlanMeta.applicable_shift_ids.map((x) => String(x ?? '').trim()).filter(Boolean)
      : [];
    const mode = (resolvedPlanMeta.shift_selection_mode ?? 'ALL_SHIFTS').trim().toUpperCase();
    if (bound.length > 0 && mode !== 'ALL_SHIFTS') {
      if (mode === 'ALL_COMBO' && bound.length > 1) {
        throw new AdminSeatsMatrixConflictException(`Plan '${resolvedPlanMeta.name ?? ''}' is a multi-shift combo bundle and cannot be allocated to a single shift`);
      }
      if (!resolvedShiftId || !bound.includes(resolvedShiftId.trim())) {
        throw new AdminSeatsMatrixConflictException(`Plan '${resolvedPlanMeta.name ?? ''}' is not eligible for the selected shift`);
      }
    }
  }

  let resolvedLockerId: string | null = null;
  if (input.lockerCode?.trim()) {
    const lkRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(locker_code) = LOWER($3)
          AND status = 'FREE'::public.admin_lockers_status_enum AND allotted_member_id IS NULL AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, seat.branch_id, input.lockerCode.trim()],
    )) as Array<{ id: string }>;
    if (!lkRows[0]) throw new AdminSeatsMatrixConflictException('Requested locker is unavailable');
    resolvedLockerId = lkRows[0].id;
  }

  const cleanCode = input.smartId?.trim() || null;
  const cleanPhone = input.phone?.trim() || null;
  const tenantTodayExpr = `COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), $13::text))::date FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE)`;
  const expiryExpr = `COALESCE($10::date, (${tenantTodayExpr} + 30))`;

  let existingMember: { id: string; status: string; phone: string | null; seat_id: string | null; shift_id: string | null; locker_id: string | null } | null = null;
  if (cleanCode) {
    const memRows = (await manager.query(
      `SELECT id::text AS id, status::text AS status, phone, seat_id::text AS seat_id, shift_id::text AS shift_id, locker_id::text AS locker_id
         FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
          AND UPPER(member_code) = UPPER($3)
        ORDER BY created_at DESC, id DESC LIMIT 1 FOR UPDATE`,
      [libraryId, seat.branch_id, cleanCode],
    )) as Array<{ id: string; status: string; phone: string | null; seat_id: string | null; shift_id: string | null; locker_id: string | null }>;
    existingMember = memRows[0] ?? null;
  }

  await assertMatrixMemberNotBlacklisted(manager, libraryId, seat.branch_id, existingMember?.id ?? null, [cleanPhone, existingMember?.phone ?? null]);
  await assertMatrixSeatShiftAvailable(manager, libraryId, seat.branch_id, seat.id, resolvedShiftId, existingMember?.id ?? null);

  let memberId = existingMember?.id ?? null;
  if (existingMember && memberId) {
    const upperStatus = (existingMember.status ?? '').toUpperCase();
    if (['BLOCKED', 'SUSPENDED', 'BANNED', 'EXPIRED', 'ALUMNI', 'INACTIVE'].includes(upperStatus)) {
      throw new AdminSeatsMatrixConflictException(`Member account is ${upperStatus} and cannot be allocated a seat without renewal or reactivation`);
    }
    await closeActiveMatrixHistoryByMemberTx(manager, libraryId, seat.branch_id, memberId);
    if (existingMember.seat_id && existingMember.seat_id !== seat.id) {
      await manager.query(
        `UPDATE public.admin_seats
            SET status = CASE WHEN status IN ('MAINTENANCE'::public.admin_seats_status_enum, 'BROKEN'::public.admin_seats_status_enum) THEN status ELSE 'FREE'::public.admin_seats_status_enum END,
                revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_members o
               WHERE o.library_id = $1::uuid AND o.branch_id = $2::uuid AND o.seat_id = $3::uuid
                 AND o.id <> $4::uuid
                 AND o.status::text IN ('ACTIVE', 'PENDING', 'SUSPENDED') AND o.deleted_at IS NULL
            )`,
        [libraryId, seat.branch_id, existingMember.seat_id, memberId],
      );
    }
    if (resolvedLockerId && existingMember.locker_id && existingMember.locker_id !== resolvedLockerId) {
      await manager.query(
        `UPDATE public.admin_lockers
            SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, seat_number = NULL, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, seat.branch_id, existingMember.locker_id],
      );
    }
    await manager.query(
      `UPDATE public.admin_members
          SET name = $3, member_code = COALESCE($4, member_code), phone = COALESCE($5, phone),
              seat_id = $6::uuid, shift_id = COALESCE($7::uuid, shift_id), plan_id = COALESCE($8::uuid, plan_id),
              locker_id = COALESCE($9::uuid, locker_id),
              expiry_date = COALESCE($10::date, expiry_date, COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), $11::text))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE) + 30),
              status = 'ACTIVE'::public.admin_members_status_enum, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId, input.studentName.trim(), cleanCode, cleanPhone, seat.id, resolvedShiftId, resolvedPlanId, resolvedLockerId, input.expiryDate?.trim() || null, ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE],
    );
  } else {
    if (quotaPolicy) {
      await quotaPolicy.assertCanCreate({ executor: manager, libraryId, resource: 'MEMBERS', delta: 1 });
    }
    memberId = randomUUID();
    const generatedCode = (cleanCode ?? `SL-${seat.seat_code}-${memberId.slice(0, 6)}`).slice(0, 32);
    const generatedEmail = `member-${memberId.slice(0, 12)}@library.local`;
    await manager.query(
      `INSERT INTO public.admin_members (
         id, library_id, branch_id, member_code, name, email, phone,
         plan_id, shift_id, seat_id, locker_id, status, fee_status, join_date, expiry_date
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7,
         $8::uuid, $9::uuid, $12::uuid, $11::uuid,
         'ACTIVE'::public.admin_members_status_enum, 'DUE'::public.admin_members_fee_status_enum,
         ${tenantTodayExpr}, ${expiryExpr}
       )`,
      [
        memberId, libraryId, seat.branch_id, generatedCode,
        input.studentName.trim(), generatedEmail, cleanPhone ?? '',
        resolvedPlanId, resolvedShiftId, input.expiryDate?.trim() || null, resolvedLockerId, seat.id, ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE,
      ],
    );
  }

  if (resolvedLockerId) {
    const lkUpdated = extractReturningRows(
      await manager.query(
        `UPDATE public.admin_lockers
            SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $3::uuid, seat_number = $4,
                allotted_date = COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), $6::text))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE),
                expiry_date = COALESCE($5::date, COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), $6::text))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), CURRENT_DATE) + 30),
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND status = 'FREE'::public.admin_lockers_status_enum AND allotted_member_id IS NULL AND deleted_at IS NULL
          RETURNING id::text AS id`,
        [libraryId, resolvedLockerId, memberId, seat.seat_code, input.expiryDate?.trim() || null, ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE],
      ),
    ) as Array<{ id: string }>;
    if (!lkUpdated[0]) throw new AdminSeatsMatrixConflictException('Requested locker is unavailable');
  }

  await manager.query(
    `UPDATE public.admin_seats
        SET status = 'OCCUPIED'::public.admin_seats_status_enum, shift_id = COALESCE($3::uuid, shift_id),
            revision = revision + 1, updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, seat.id, resolvedShiftId],
  );

  // NOTE: admin_payments / manager_member_subscriptions are intentionally omitted here because
  // AdminSeatsMatrixAllocateSeatDto carries no payment/billing contract fields (CONTRACT_MISSING).
  await insertActiveMatrixHistoryTx(manager, {
    libraryId,
    branchId: seat.branch_id,
    seatId: seat.id,
    memberId,
    shiftId: resolvedShiftId ?? existingMember?.shift_id ?? null,
    lockerId: resolvedLockerId ?? existingMember?.locker_id ?? null,
    planId: resolvedPlanId,
    expiryDate: input.expiryDate?.trim() || null,
    reason: existingMember?.seat_id && existingMember.seat_id !== seat.id ? 'Seat Swap' : 'Seat Matrix Allocation',
  });

  return { id: seat.id, status: 'OCCUPIED', memberId };
}
