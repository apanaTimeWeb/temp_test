// RESPONSIBILITY: Module-local blacklist guard and manager_seat_allocation_history helpers for seat matrix.
// FLOW: allocation.repository.ts | write.repository.ts -> admin-seats-matrix-history.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import { AdminSeatsMatrixConflictException } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';

import type { EntityManager } from 'typeorm';

const TENANT_TODAY_LIB1_SQL = `COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), '${ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE}'))::date FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), (NOW() AT TIME ZONE '${ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE}')::date)`;
const TENANT_TODAY_LIB2_SQL = `COALESCE((SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), '${ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE}'))::date FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1), (NOW() AT TIME ZONE '${ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE}')::date)`;

export async function assertMatrixMemberNotBlacklisted(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string | null,
  phones: ReadonlyArray<string | null | undefined>,
): Promise<void> {
  const normalizedPhones = Array.from(
    new Set(
      phones
        .map((p) => String(p ?? '').replace(/\D/g, '').slice(-10))
        .filter((d) => d.length >= 7),
    ),
  );
  if (!memberId && normalizedPhones.length === 0) return;

  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= ${TENANT_TODAY_LIB1_SQL})
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND (
          ($3::uuid IS NOT NULL AND member_id = $3::uuid)
          OR (cardinality($4::text[]) > 0 AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = ANY($4::text[]))
        )
      LIMIT 1`,
    [libraryId, branchId, memberId, normalizedPhones],
  )) as Array<{ id: string }>;

  if (rows[0]) {
    throw new AdminSeatsMatrixConflictException('Member is currently blacklisted and cannot be allocated a seat');
  }
}

export async function closeActiveMatrixHistoryByMemberTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<void> {
  await manager.query(
    `UPDATE public.manager_seat_allocation_history
        SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
            occupied_till = GREATEST(occupied_from, ${TENANT_TODAY_LIB1_SQL}),
            duration_days = GREATEST(0, (${TENANT_TODAY_LIB1_SQL} - occupied_from)),
            updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
    [libraryId, branchId, memberId],
  );
}

export async function closeActiveMatrixHistoryBySeatTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  seatId: string,
): Promise<void> {
  await manager.query(
    `UPDATE public.manager_seat_allocation_history
        SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
            occupied_till = GREATEST(occupied_from, ${TENANT_TODAY_LIB1_SQL}),
            duration_days = GREATEST(0, (${TENANT_TODAY_LIB1_SQL} - occupied_from)),
            updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid
        AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
    [libraryId, branchId, seatId],
  );
}

export async function insertActiveMatrixHistoryTx(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly seatId: string;
    readonly memberId: string;
    readonly shiftId: string | null;
    readonly lockerId: string | null;
    readonly planId: string | null;
    readonly expiryDate: string | null;
    readonly reason: string;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO public.manager_seat_allocation_history (
       id, library_id, branch_id, seat_id, member_id, shift_id, locker_id,
       occupied_from, duration_days, reason, status
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid,
       ${TENANT_TODAY_LIB2_SQL},
       GREATEST(1, COALESCE(
         CASE WHEN $8::date IS NOT NULL THEN ($8::date - ${TENANT_TODAY_LIB2_SQL}) ELSE NULL END,
         (SELECT p.duration_days FROM public.admin_membership_plans p WHERE p.library_id = $2::uuid AND p.id = $9::uuid AND p.deleted_at IS NULL LIMIT 1),
         30
       )),
       $10,
       'ACTIVE'::public.manager_seat_allocation_history_status_enum
     )`,
    [
      randomUUID(),
      input.libraryId,
      input.branchId,
      input.seatId,
      input.memberId,
      input.shiftId,
      input.lockerId,
      input.expiryDate,
      input.planId,
      input.reason,
    ],
  );
}
