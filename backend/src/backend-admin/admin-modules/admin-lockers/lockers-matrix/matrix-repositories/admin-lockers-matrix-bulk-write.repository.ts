// RESPONSIBILITY: Transactional bulk locker creation repository with qualified RETURNING and enum casts.
// FLOW: AdminLockersMatrixService -> AdminLockersMatrixBulkWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminLockersMatrixConflictException } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';
import { mapLockerRow } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';
import { RETURNING_LOCKER_COLS } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import type { AdminLockersBulkDeleteResultDomain, AdminLockersBulkResultDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import type { LockerSqlRow } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-types/admin-lockers-matrix.types.js';

@Injectable()
export class AdminLockersMatrixBulkWriteRepository {
  /**
   * Inserts non-existing locker codes in bulk and reports skipped (active or soft-deleted) codes.
   */
  async bulkCreateLockers(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    codes: readonly string[],
    quotaPolicy?: CoreQuotaPolicyService,
    monthlyRentMinor?: number | null,
  ): Promise<AdminLockersBulkResultDomain> {
    await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${libraryId.toLowerCase()}:LOCKERS`]);
    const upperCodes = codes.map((c) => c.toUpperCase());
    const existingRows = (await manager.query(
      `SELECT locker_code
         FROM public.admin_lockers
        WHERE library_id = $1::uuid
          AND branch_id = $2::uuid
          AND UPPER(locker_code) = ANY($3::text[])`,
      [libraryId, branchId, upperCodes],
    )) as Array<{ locker_code: string }>;

    const existingSet = new Set(existingRows.map((r) => String(r.locker_code).toUpperCase()));
    const codesToInsert = codes.filter((c) => !existingSet.has(c.toUpperCase()));

    if (codesToInsert.length === 0) {
      throw new AdminLockersMatrixConflictException('All requested locker codes already exist in this branch');
    }

    // Respect optional branch locker_capacity ceiling when configured (> 0).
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
    if (maxCap > 0 && currentCount + codesToInsert.length > maxCap) {
      throw new AdminLockersMatrixConflictException(
        `Branch locker capacity limit (${maxCap}) exceeded: currently ${currentCount}, trying to add ${codesToInsert.length}.`,
      );
    }

    if (quotaPolicy) {
      await quotaPolicy.assertCanCreate({ executor: manager, libraryId, resource: 'LOCKERS', delta: codesToInsert.length });
    }

    const rentVal = typeof monthlyRentMinor === 'number' && Number.isSafeInteger(monthlyRentMinor) && monthlyRentMinor >= 0 ? String(monthlyRentMinor) : null;
    const params: unknown[] = [libraryId, branchId, rentVal];
    const valueClauses = codesToInsert.map((code) => {
      const idIdx = params.push(randomUUID());
      const codeIdx = params.push(code);
      return `($${idIdx}::uuid, $1::uuid, $2::uuid, $${codeIdx}, 'FREE'::public.admin_lockers_status_enum, $3::bigint, 0)`;
    });

    const rows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, status, monthly_rent_minor, revision)
         VALUES ${valueClauses.join(', ')}
         ON CONFLICT DO NOTHING
         RETURNING ${RETURNING_LOCKER_COLS}`,
        params,
      ),
    ) as LockerSqlRow[];

    const created = rows.map(mapLockerRow);
    const createdSet = new Set(created.map((c) => c.lockerCode.toUpperCase()));
    const skippedCodes = codes.filter((c) => !createdSet.has(c.toUpperCase()));
    return { created, skippedCodes, totalCreated: created.length };
  }

  /**
   * Soft-deletes only unoccupied FREE lockers matching the requested codes; occupied/maintenance lockers are skipped.
   */
  async bulkDeleteLockers(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    codes: readonly string[],
  ): Promise<AdminLockersBulkDeleteResultDomain> {
    const upperCodes = codes.map((c) => c.toUpperCase());
    const lockedRows = (await manager.query(
      `SELECT id::text AS id, locker_code, status::text AS status, allotted_member_id::text AS allotted_member_id
         FROM public.admin_lockers
        WHERE library_id = $1::uuid
          AND branch_id = $2::uuid
          AND deleted_at IS NULL
          AND UPPER(locker_code) = ANY($3::text[])
        FOR UPDATE`,
      [libraryId, branchId, upperCodes],
    )) as Array<{ id: string; locker_code: string; status: string; allotted_member_id: string | null }>;

    const deletable = lockedRows.filter((r) => r.status === 'FREE' && !r.allotted_member_id);
    const skippedCodes = lockedRows
      .filter((r) => r.status !== 'FREE' || Boolean(r.allotted_member_id))
      .map((r) => r.locker_code);

    if (deletable.length === 0) {
      return { deletedIds: [], deletedCodes: [], skippedCodes, totalDeleted: 0 };
    }

    const deletableIds = deletable.map((r) => r.id);
    const updatedRows = extractReturningRows(
      await manager.query(
        `UPDATE public.admin_lockers
            SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
          WHERE library_id = $1::uuid
            AND branch_id = $2::uuid
            AND id = ANY($3::uuid[])
            AND deleted_at IS NULL
            AND status = 'FREE'::public.admin_lockers_status_enum
            AND allotted_member_id IS NULL
          RETURNING id::text AS id, locker_code`,
        [libraryId, branchId, deletableIds],
      ),
    ) as Array<{ id: string; locker_code: string }>;

    return {
      deletedIds: updatedRows.map((r) => r.id),
      deletedCodes: updatedRows.map((r) => r.locker_code),
      skippedCodes,
      totalDeleted: updatedRows.length,
    };
  }
}
