// RESPONSIBILITY: Repository for TENANT_DB admin_lockers (Rule 7).
// FLOW: AdminLockersMatrixService -> AdminLockersMatrixRepository -> PostgreSQL (admin_lockers, branches)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminLockersMatrixMapper,
  type AdminLockerDbRow,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

@Injectable()
export class AdminLockersMatrixRepository {
  constructor(private readonly mapper: AdminLockersMatrixMapper) {}

  /**
   * [Scope: TENANT_DB] Lists lockers for tenant/branch.
   */
  async listByLibraryId(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminLockersMatrixDomain[]> {
    const rows = (await manager.query(
      branchId
        ? `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, locker_code, status,
                  allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
                  allotted_member_id::text AS allotted_member_id,
                  allotted_date::text AS allotted_date, expiry_date::text AS expiry_date
           FROM public.admin_lockers
           WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
           ORDER BY locker_code ASC`
        : `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, locker_code, status,
                  allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
                  allotted_member_id::text AS allotted_member_id,
                  allotted_date::text AS allotted_date, expiry_date::text AS expiry_date
           FROM public.admin_lockers
           WHERE library_id = $1::uuid AND deleted_at IS NULL
           ORDER BY locker_code ASC`,
      branchId ? [libraryId, branchId] : [libraryId],
    )) as AdminLockerDbRow[];
    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Verifies branch exists for tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Creates a physical locker in a branch.
   */
  async createLocker(manager: EntityManager, libraryId: string, branchId: string, lockerCode: string): Promise<AdminLockersMatrixDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'FREE', 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, locker_code, status,
                 allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
                 allotted_member_id::text AS allotted_member_id,
                 allotted_date::text AS allotted_date, expiry_date::text AS expiry_date`,
      [randomUUID(), libraryId, branchId, lockerCode],
    )) as AdminLockerDbRow[];
    if (!rows[0]) throw new InternalServerErrorException('LOCKER_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates locker status or allotment details.
   */
  async updateLocker(
    manager: EntityManager,
    libraryId: string,
    lockerId: string,
    patch: { status?: string; allottedMemberId?: string; allottedByManager?: string; allottedDate?: string; expiryDate?: string },
    branchId?: string,
  ): Promise<AdminLockersMatrixDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_lockers
       SET status = COALESCE($3, status),
           allotted_member_id = COALESCE($4::uuid, allotted_member_id),
           allotted_by_manager = COALESCE($5, allotted_by_manager),
           allotted_date = COALESCE($6::date, allotted_date),
           expiry_date = COALESCE($7::date, expiry_date),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($8::uuid IS NULL OR branch_id = $8::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, locker_code, status,
                 allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
                 allotted_member_id::text AS allotted_member_id,
                 allotted_date::text AS allotted_date, expiry_date::text AS expiry_date`,
      [
        libraryId,
        lockerId,
        patch.status ?? null,
        patch.allottedMemberId ?? null,
        patch.allottedByManager ?? null,
        patch.allottedDate ?? null,
        patch.expiryDate ?? null,
        branchId ?? null,
      ],
    )) as AdminLockerDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }
}
