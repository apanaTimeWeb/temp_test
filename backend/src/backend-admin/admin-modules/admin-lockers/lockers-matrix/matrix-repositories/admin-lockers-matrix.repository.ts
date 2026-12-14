// RESPONSIBILITY: Repository for TENANT_DB admin_lockers (Rule 7).
// FLOW: AdminLockersMatrixService -> AdminLockersMatrixRepository -> PostgreSQL (admin_lockers, branches)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminLockersMatrixConflictException } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';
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
   * [Scope: TENANT_DB] Lists lockers for tenant/branch with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    page = 1,
    limit = 50,
    search?: string,
  ): Promise<{ items: AdminLockersMatrixDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (locker_code ILIKE $${idx} OR COALESCE(allotted_by_manager, '') ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_lockers${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, locker_code, status,
              allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
              allotted_member_id::text AS allotted_member_id,
              allotted_date::text AS allotted_date, expiry_date::text AS expiry_date
       FROM public.admin_lockers${whereSql}
       ORDER BY locker_code ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminLockerDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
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
   * [Scope: TENANT_DB] Updates locker status or allotment details while preventing duplicate active locker assignments.
   */
  async updateLocker(
    manager: EntityManager,
    libraryId: string,
    lockerId: string,
    patch: { status?: string; allottedMemberId?: string; allottedByManager?: string; allottedDate?: string; expiryDate?: string },
    branchId?: string,
  ): Promise<AdminLockersMatrixDomain | null> {
    if (patch.status === 'OCCUPIED' && patch.allottedMemberId) {
      const existingMemberLockers = (await manager.query(
        `SELECT id::text AS id FROM public.admin_lockers
         WHERE library_id = $1::uuid AND id <> $2::uuid AND allotted_member_id = $3::uuid
           AND status = 'OCCUPIED' AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, lockerId, patch.allottedMemberId],
      )) as Array<{ id: string }>;
      if (existingMemberLockers.length > 0) {
        throw new AdminLockersMatrixConflictException();
      }
    }

    const clearAllotment = patch.status === 'FREE';
    const occupyGuard = patch.status === 'OCCUPIED' ? ` AND status <> 'OCCUPIED'` : '';
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_lockers
       SET status = COALESCE($3, status),
           allotted_member_id = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($4::uuid, allotted_member_id) END,
           allotted_by_staff_id = CASE WHEN $9::boolean THEN NULL ELSE allotted_by_staff_id END,
           allotted_by_manager = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($5, allotted_by_manager) END,
           allotted_date = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($6::date, allotted_date) END,
           expiry_date = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($7::date, expiry_date) END,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($8::uuid IS NULL OR branch_id = $8::uuid) AND deleted_at IS NULL${occupyGuard}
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
        clearAllotment,
      ],
    )) as AdminLockerDbRow[];
    if (!rows[0] && patch.status === 'OCCUPIED') {
      const existing = (await manager.query(
        `SELECT status FROM public.admin_lockers
         WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, lockerId, branchId ?? null],
      )) as Array<{ status: string }>;
      if (existing[0]?.status === 'OCCUPIED') {
        throw new AdminLockersMatrixConflictException();
      }
    }
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }
}
