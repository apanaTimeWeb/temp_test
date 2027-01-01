// RESPONSIBILITY: Transactional bulk soft-delete repository for unoccupied FREE seats with FOR UPDATE locks.
// FLOW: AdminSeatsMatrixService -> AdminSeatsMatrixBulkWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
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
   * Atomically creates multiple seats in one DB transaction while respecting plan seat_limit and branch capacity.
   */
  async bulkCreateSeats(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    codes: readonly string[],
    zoneLabel: string | null,
    status: 'FREE' | 'MAINTENANCE',
    quotaPolicy?: CoreQuotaPolicyService,
  ): Promise<{ createdIds: string[]; createdCodes: string[]; skippedCodes: string[]; totalCreated: number }> {
    await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${libraryId.toLowerCase()}:SEATS`]);
    const upperCodes = codes.map((c) => c.toUpperCase());
    const existingRows = (await manager.query(
      `SELECT seat_code FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
          AND UPPER(seat_code) = ANY($3::text[])`,
      [libraryId, branchId, upperCodes],
    )) as Array<{ seat_code: string }>;
    const existingSet = new Set(existingRows.map((r) => String(r.seat_code).toUpperCase()));
    const toInsert = codes.filter((c) => !existingSet.has(c.toUpperCase()));
    if (toInsert.length === 0) {
      return { createdIds: [], createdCodes: [], skippedCodes: [...codes], totalCreated: 0 };
    }
    const capRows = (await manager.query(
      `SELECT COALESCE(abs.total_capacity, b.capacity, 0)::int AS total_capacity,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.deleted_at IS NULL) AS current_count
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings abs
           ON abs.library_id = b.library_id AND abs.branch_id = b.id AND abs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid AND b.id = $2::uuid AND b.deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ total_capacity: number; current_count: number }>;
    const maxCap = Number(capRows[0]?.total_capacity ?? 0);
    const currentCount = Number(capRows[0]?.current_count ?? 0);
    if (maxCap > 0 && currentCount + toInsert.length > maxCap) {
      throw new Error(`SEAT_BRANCH_CAP_EXCEEDED:${maxCap}:${currentCount}:${toInsert.length}`);
    }
    if (quotaPolicy) {
      await quotaPolicy.assertCanCreate({ executor: manager, libraryId, resource: 'SEATS', delta: toInsert.length });
    }
    const params: unknown[] = [libraryId, branchId, zoneLabel, status];
    const values = toInsert.map((code) => {
      const idIdx = params.push(randomUUID());
      const codeIdx = params.push(code);
      return `($${idIdx}::uuid, $1::uuid, $2::uuid, $${codeIdx}, $3, $4::text::public.admin_seats_status_enum, 0)`;
    });
    const inserted = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, status, revision)
         VALUES ${values.join(', ')}
         ON CONFLICT DO NOTHING
         RETURNING id::text AS id, seat_code`,
        params,
      ),
    ) as Array<{ id: string; seat_code: string }>;
    const createdSet = new Set(inserted.map((r) => r.seat_code.toUpperCase()));
    return {
      createdIds: inserted.map((r) => r.id),
      createdCodes: inserted.map((r) => r.seat_code),
      skippedCodes: codes.filter((c) => !createdSet.has(c.toUpperCase())),
      totalCreated: inserted.length,
    };
  }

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
