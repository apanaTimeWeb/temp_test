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
import type { AdminLockersBulkResultDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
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
  ): Promise<AdminLockersBulkResultDomain> {
    if (quotaPolicy) {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${libraryId.toLowerCase()}:LOCKERS`]);
    }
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

    if (quotaPolicy) {
      await quotaPolicy.assertCanCreate({ executor: manager, libraryId, resource: 'LOCKERS', delta: codesToInsert.length });
    }

    const params: unknown[] = [libraryId, branchId];
    const valueClauses = codesToInsert.map((code) => {
      const idIdx = params.push(randomUUID());
      const codeIdx = params.push(code);
      return `($${idIdx}::uuid, $1::uuid, $2::uuid, $${codeIdx}, 'FREE'::public.admin_lockers_status_enum, 0)`;
    });

    const rows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, status, revision)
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
}
