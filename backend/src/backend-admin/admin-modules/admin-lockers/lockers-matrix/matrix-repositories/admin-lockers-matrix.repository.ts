// RESPONSIBILITY: Repository for TENANT_DB admin_lockers (Rule 7).
// FLOW: AdminLockersMatrixService -> AdminLockersMatrixRepository -> PostgreSQL (admin_lockers, branches)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { AdminLockersMatrixConflictException } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';
import {
  AdminLockersMatrixMapper,
  type AdminLockerDbRow,
  type AdminLockerPolicyDbRow,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminLockerPolicyDomain,
  AdminLockersMatrixDomain,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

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
    let whereSql = ` WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND l.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (l.locker_code ILIKE $${idx} OR COALESCE(l.allotted_by_manager, '') ILIKE $${idx} OR COALESCE(l.key_number, '') ILIKE $${idx} OR COALESCE(l.seat_number, '') ILIKE $${idx} OR COALESCE(m.name, '') ILIKE $${idx} OR COALESCE(m.member_code, '') ILIKE $${idx} OR COALESCE(m.phone, '') ILIKE $${idx} OR COALESCE(b.name, '') ILIKE $${idx})`;
    }

    const fromSql =
      ` FROM public.admin_lockers l` +
      ` LEFT JOIN public.admin_members m ON m.id = l.allotted_member_id AND m.library_id = l.library_id AND m.deleted_at IS NULL` +
      ` LEFT JOIN public.branches b ON b.id = l.branch_id AND b.deleted_at IS NULL`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total${fromSql}${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT l.id::text AS id, l.library_id::text AS library_id, l.branch_id::text AS branch_id,
              b.name AS branch_name, l.locker_code, l.status,
              l.allotted_by_staff_id::text AS allotted_by_staff_id, l.allotted_by_manager,
              l.allotted_member_id::text AS allotted_member_id,
              m.name AS student_name, m.member_code AS smart_id, m.phone AS student_phone,
              l.allotted_date::text AS allotted_date, l.expiry_date::text AS expiry_date,
              l.key_number, l.seat_number, l.lost_key_reported,
              l.lost_key_fine_minor::text AS lost_key_fine_minor${fromSql}${whereSql}
       ORDER BY l.locker_code ASC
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
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 locker_code, status,
                 allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
                 allotted_member_id::text AS allotted_member_id,
                 allotted_date::text AS allotted_date, expiry_date::text AS expiry_date,
                 key_number, seat_number, lost_key_reported,
                 lost_key_fine_minor::text AS lost_key_fine_minor`,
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
    patch: {
      status?: string;
      allottedMemberId?: string;
      studentName?: string;
      smartId?: string;
      allottedByManager?: string;
      allottedDate?: string;
      expiryDate?: string;
      keyNumber?: string;
      seatNumber?: string;
      lostKeyReported?: boolean;
      lostKeyFineMinor?: number;
    },
    branchId?: string,
  ): Promise<AdminLockersMatrixDomain | null> {
    let resolvedMemberId = patch.allottedMemberId;
    if (patch.status === 'OCCUPIED' && !resolvedMemberId && (patch.smartId || patch.studentName)) {
      const memberRows = (await manager.query(
        `SELECT id::text AS id FROM public.admin_members
         WHERE library_id = $1::uuid AND deleted_at IS NULL
           AND (($2::text IS NOT NULL AND UPPER(member_code) = UPPER($2))
                OR ($3::text IS NOT NULL AND LOWER(name) = LOWER($3)))
         LIMIT 1`,
        [libraryId, patch.smartId ?? null, patch.studentName ?? null],
      )) as Array<{ id: string }>;
      if (memberRows[0]?.id) {
        resolvedMemberId = memberRows[0].id;
      }
    }

    if (patch.status === 'OCCUPIED' && resolvedMemberId) {
      const existingMemberLockers = (await manager.query(
        `SELECT id::text AS id FROM public.admin_lockers
         WHERE library_id = $1::uuid AND id <> $2::uuid AND allotted_member_id = $3::uuid
           AND status = 'OCCUPIED' AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId, lockerId, resolvedMemberId],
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
           key_number = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($10, key_number) END,
           seat_number = CASE WHEN $9::boolean THEN NULL ELSE COALESCE($11, seat_number) END,
           lost_key_reported = CASE WHEN $9::boolean THEN false ELSE COALESCE($12::boolean, lost_key_reported) END,
           lost_key_fine_minor = CASE WHEN $9::boolean THEN 0 ELSE COALESCE($13::bigint, lost_key_fine_minor) END,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($8::uuid IS NULL OR branch_id = $8::uuid) AND deleted_at IS NULL${occupyGuard}
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 locker_code, status,
                 allotted_by_staff_id::text AS allotted_by_staff_id, allotted_by_manager,
                 allotted_member_id::text AS allotted_member_id,
                 (SELECT m.name FROM public.admin_members m WHERE m.id = allotted_member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
                 (SELECT m.member_code FROM public.admin_members m WHERE m.id = allotted_member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
                 (SELECT m.phone FROM public.admin_members m WHERE m.id = allotted_member_id AND m.library_id = library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
                 allotted_date::text AS allotted_date, expiry_date::text AS expiry_date,
                 key_number, seat_number, lost_key_reported,
                 lost_key_fine_minor::text AS lost_key_fine_minor`,
      [
        libraryId,
        lockerId,
        patch.status ?? null,
        resolvedMemberId ?? null,
        patch.allottedByManager ?? null,
        patch.allottedDate ?? null,
        patch.expiryDate ?? null,
        branchId ?? null,
        clearAllotment,
        patch.keyNumber ?? null,
        patch.seatNumber ?? null,
        patch.lostKeyReported ?? null,
        patch.lostKeyFineMinor !== undefined ? String(patch.lostKeyFineMinor) : null,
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

  /**
   * [Scope: TENANT_DB] Returns locker pricing policy for branch override or tenant default.
   */
  async getPolicy(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<AdminLockerPolicyDomain> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
              monthly_rent_minor::text AS monthly_rent_minor,
              security_deposit_minor::text AS security_deposit_minor,
              lost_key_fee_minor::text AS lost_key_fee_minor,
              late_fee_per_day_minor::text AS late_fee_per_day_minor,
              currency, updated_at
       FROM public.admin_locker_policies
       WHERE library_id = $1::uuid AND deleted_at IS NULL
         AND ($2::uuid IS NULL AND branch_id IS NULL OR branch_id = $2::uuid OR branch_id IS NULL)
       ORDER BY CASE WHEN $2::uuid IS NOT NULL AND branch_id = $2::uuid THEN 0 ELSE 1 END
       LIMIT 1`,
      [libraryId, branchId ?? null],
    )) as AdminLockerPolicyDbRow[];

    if (rows[0]) {
      return this.mapper.toPolicyDomain(rows[0]);
    }
    return {
      id: 'default',
      libraryId,
      branchId: branchId ?? null,
      monthlyRentMinor: '20000',
      securityDepositMinor: '50000',
      lostKeyFeeMinor: '15000',
      lateFeePerDayMinor: '2000',
      currency: 'INR',
      updatedAt: new Date(0).toISOString(),
    };
  }

  /**
   * [Scope: TENANT_DB] Upserts locker pricing policy for tenant or specific branch.
   */
  async upsertPolicy(
    manager: EntityManager,
    libraryId: string,
    input: {
      branchId?: string | null;
      monthlyRentMinor: number;
      securityDepositMinor: number;
      lostKeyFeeMinor: number;
      lateFeePerDayMinor: number;
      currency: string;
    },
  ): Promise<AdminLockerPolicyDomain> {
    const targetBranch = input.branchId ?? null;
    const updated = extractReturningRows(await manager.query(
      `UPDATE public.admin_locker_policies
       SET monthly_rent_minor = $3::bigint,
           security_deposit_minor = $4::bigint,
           lost_key_fee_minor = $5::bigint,
           late_fee_per_day_minor = $6::bigint,
           currency = $7,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid
         AND (($2::uuid IS NULL AND branch_id IS NULL) OR branch_id = $2::uuid)
         AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 monthly_rent_minor::text AS monthly_rent_minor,
                 security_deposit_minor::text AS security_deposit_minor,
                 lost_key_fee_minor::text AS lost_key_fee_minor,
                 late_fee_per_day_minor::text AS late_fee_per_day_minor,
                 currency, updated_at`,
      [
        libraryId,
        targetBranch,
        String(input.monthlyRentMinor),
        String(input.securityDepositMinor),
        String(input.lostKeyFeeMinor),
        String(input.lateFeePerDayMinor),
        input.currency,
      ],
    )) as AdminLockerPolicyDbRow[];

    if (updated[0]) {
      return this.mapper.toPolicyDomain(updated[0]);
    }

    const inserted = (await manager.query(
      `INSERT INTO public.admin_locker_policies
         (id, library_id, branch_id, monthly_rent_minor, security_deposit_minor, lost_key_fee_minor, late_fee_per_day_minor, currency, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::bigint, $5::bigint, $6::bigint, $7::bigint, $8, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 monthly_rent_minor::text AS monthly_rent_minor,
                 security_deposit_minor::text AS security_deposit_minor,
                 lost_key_fee_minor::text AS lost_key_fee_minor,
                 late_fee_per_day_minor::text AS late_fee_per_day_minor,
                 currency, updated_at`,
      [
        randomUUID(),
        libraryId,
        targetBranch,
        String(input.monthlyRentMinor),
        String(input.securityDepositMinor),
        String(input.lostKeyFeeMinor),
        String(input.lateFeePerDayMinor),
        input.currency,
      ],
    )) as AdminLockerPolicyDbRow[];

    if (!inserted[0]) throw new InternalServerErrorException('LOCKER_POLICY_UPSERT_EMPTY_RESULT');
    return this.mapper.toPolicyDomain(inserted[0]);
  }
}
