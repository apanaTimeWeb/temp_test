// RESPONSIBILITY: Transactional bulk locker creation repository for TENANT_DB public.admin_lockers (Rule 7, Rule 75).
// FLOW: AdminLockersMatrixService -> AdminLockersMatrixBulkWriteRepository -> PostgreSQL (admin_lockers)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { AdminLockersMatrixConflictException } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';
import {
  AdminLockersMatrixMapper,
  type AdminLockerDbRow,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

export interface AdminLockersBulkResultDomain {
  readonly created: AdminLockersMatrixDomain[];
  readonly skippedCodes: string[];
  readonly totalCreated: number;
}

/**
 * [Scope: TENANT_DB] Handles batch range inserts for physical branch lockers.
 */
@Injectable()
export class AdminLockersMatrixBulkWriteRepository {
  constructor(private readonly mapper: AdminLockersMatrixMapper) {}

  async bulkCreateLockers(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    codes: readonly string[],
  ): Promise<AdminLockersBulkResultDomain> {
    const existingRows = (await manager.query(
      `SELECT locker_code
         FROM public.admin_lockers
        WHERE library_id = $1::uuid
          AND branch_id = $2::uuid
          AND locker_code = ANY($3::text[])
          AND deleted_at IS NULL`,
      [libraryId, branchId, [...codes]],
    )) as Array<{ locker_code: string }>;

    const existingSet = new Set(existingRows.map((r) => String(r.locker_code).toUpperCase()));
    const skippedCodes = codes.filter((c) => existingSet.has(c.toUpperCase()));
    const codesToInsert = codes.filter((c) => !existingSet.has(c.toUpperCase()));

    if (codesToInsert.length === 0) {
      throw new AdminLockersMatrixConflictException();
    }

    const params: unknown[] = [libraryId, branchId];
    const valueClauses = codesToInsert.map((code) => {
      const idIdx = params.push(randomUUID());
      const codeIdx = params.push(code);
      return `($${idIdx}::uuid, $1::uuid, $2::uuid, $${codeIdx}, 'FREE', 0)`;
    });

    const rows = (await manager.query(
      `INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, status, revision)
       VALUES ${valueClauses.join(', ')}
       ON CONFLICT DO NOTHING
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 locker_code, status,
                 allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
                 allotted_member_id::text AS allotted_member_id,
                 allotted_date::text AS allotted_date, expiry_date::text AS expiry_date,
                 key_number, seat_number, lost_key_reported,
                 lost_key_fine_minor::text AS lost_key_fine_minor`,
      params,
    )) as AdminLockerDbRow[];

    const created = rows.map((r) => this.mapper.toDomain(r));
    return { created, skippedCodes, totalCreated: created.length };
  }
}
