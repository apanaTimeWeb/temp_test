// RESPONSIBILITY: Transactional bulk soft-delete repository for unoccupied FREE seats with FOR UPDATE locks.
// FLOW: AdminSeatsMatrixService -> AdminSeatsMatrixBulkWriteRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type { AdminSeatsMatrixBulkDeleteResultDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';

export function buildSeatBulkRangeCodes(
  prefix: string | undefined,
  startNumber: number,
  endNumber: number,
  padWidth?: number,
): string[] {
  const cleanPrefix = (prefix ?? '').trim().toUpperCase();
  const width = padWidth !== undefined ? Math.max(1, padWidth) : (cleanPrefix ? 2 : 1);
  const count = endNumber - startNumber + 1;
  return Array.from({ length: count }, (_, idx) => {
    const num = startNumber + idx;
    const padded = width > 1 ? String(num).padStart(width, '0') : String(num);
    return cleanPrefix ? `${cleanPrefix}${padded}` : padded;
  });
}

@Injectable()
export class AdminSeatsMatrixBulkWriteRepository {
  /**
   * Soft-deletes only unoccupied FREE seats with no active member in admin_members; skips all other seats.
   */
  async bulkDeleteSeats(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    codes: readonly string[],
  ): Promise<AdminSeatsMatrixBulkDeleteResultDomain> {
    const upperCodes = codes.map((c) => c.toUpperCase());
    const lockedRows = (await manager.query(
      `SELECT s.id::text AS id,
              s.seat_code,
              s.status::text AS status,
              EXISTS (
                SELECT 1
                  FROM public.admin_members m
                 WHERE m.library_id = s.library_id
                   AND m.branch_id = s.branch_id
                   AND m.seat_id = s.id
                   AND m.status = 'ACTIVE'::public.admin_members_status_enum
                   AND m.deleted_at IS NULL
              ) AS has_active_member
         FROM public.admin_seats s
        WHERE s.library_id = $1::uuid
          AND s.branch_id = $2::uuid
          AND s.deleted_at IS NULL
          AND UPPER(s.seat_code) = ANY($3::text[])
        FOR UPDATE OF s`,
      [libraryId, branchId, upperCodes],
    )) as Array<{ id: string; seat_code: string; status: string; has_active_member: boolean }>;

    const deletable = lockedRows.filter((r) => r.status === 'FREE' && !r.has_active_member);
    const skippedCodes = lockedRows
      .filter((r) => r.status !== 'FREE' || Boolean(r.has_active_member))
      .map((r) => r.seat_code);

    if (deletable.length === 0) {
      return { deletedIds: [], deletedCodes: [], skippedCodes, totalDeleted: 0 };
    }

    const deletableIds = deletable.map((r) => r.id);
    const updatedRows = extractReturningRows(
      await manager.query(
        `UPDATE public.admin_seats s
            SET deleted_at = NOW(), updated_at = CURRENT_TIMESTAMP, revision = s.revision + 1
          WHERE s.library_id = $1::uuid
            AND s.branch_id = $2::uuid
            AND s.id = ANY($3::uuid[])
            AND s.deleted_at IS NULL
            AND s.status = 'FREE'::public.admin_seats_status_enum
            AND NOT EXISTS (
              SELECT 1
                FROM public.admin_members m
               WHERE m.library_id = s.library_id
                 AND m.branch_id = s.branch_id
                 AND m.seat_id = s.id
                 AND m.status = 'ACTIVE'::public.admin_members_status_enum
                 AND m.deleted_at IS NULL
            )
          RETURNING s.id::text AS id, s.seat_code`,
        [libraryId, branchId, deletableIds],
      ),
    ) as Array<{ id: string; seat_code: string }>;

    return {
      deletedIds: updatedRows.map((r) => r.id),
      deletedCodes: updatedRows.map((r) => r.seat_code),
      skippedCodes,
      totalDeleted: updatedRows.length,
    };
  }
}
