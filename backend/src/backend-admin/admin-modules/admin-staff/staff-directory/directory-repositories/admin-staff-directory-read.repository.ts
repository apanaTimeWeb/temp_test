// RESPONSIBILITY: Concern-split read-only repository for admin_staff listings, detail lookups, and row locking.
// FLOW: AdminStaffDirectoryService -> AdminStaffDirectoryReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  AdminStaffDirectoryNotFoundException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import {
  type AdminStaffSqlRow,
  mapAdminStaffRowToDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminStaffDirectoryDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

const LAST_ACTIVE_EXPR = `COALESCE(
  s.last_active_at,
  (SELECT MAX(us.last_seen_at) FROM public.user_sessions us WHERE us.user_id = s.master_user_id AND us.deleted_at IS NULL),
  (SELECT MAX(la.occurred_at) FROM public.user_login_attempts la WHERE la.user_id = s.master_user_id AND la.status = 'SUCCESS')
) AS last_active_at`;

@Injectable()
export class AdminStaffDirectoryReadRepository {
  /** Lists paginated branch staff and managers with deterministic ordering (read-only, no backfill writes). */
  async listStaff(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    roleLabel?: string,
    limit = 25,
    offset = 0,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<{ items: AdminStaffDirectoryDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND s.status = $${params.length}::public.admin_staff_status_enum`;
    }
    if (roleLabel) {
      params.push(roleLabel);
      whereSql += ` AND LOWER(s.role_label) = LOWER($${params.length})`;
    }
    if (dateFrom) {
      params.push(dateFrom);
      whereSql += ` AND s.created_at::date >= $${params.length}::date`;
    }
    if (dateTo) {
      params.push(dateTo);
      whereSql += ` AND s.created_at::date <= $${params.length}::date`;
    }
    const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_staff s${whereSql}`, params)) as Array<{ total: number }>;
    const rows = (await manager.query(
      `SELECT s.id, s.library_id, s.branch_id, s.master_user_id, s.branch_manager_assignment_id,
              s.staff_code, s.name, s.username, s.email, s.phone, s.role_label,
              s.status::text AS status, s.base_salary_minor, s.currency, ${LAST_ACTIVE_EXPR},
              s.bank_details, s.upi_id, s.photo_storage_key, s.revision, s.created_at, s.updated_at, b.name AS branch_name
         FROM public.admin_staff s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY s.created_at DESC, s.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as AdminStaffSqlRow[];
    return { items: rows.map(mapAdminStaffRowToDomain), total: Number(countRows[0]?.total ?? 0) };
  }

  /** Fetches a single staff member scoped to library and optional branch. */
  async getById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminStaffDirectoryDomain> {
    const rows = (await manager.query(
      `SELECT s.id, s.library_id, s.branch_id, s.master_user_id, s.branch_manager_assignment_id,
              s.staff_code, s.name, s.username, s.email, s.phone, s.role_label,
              s.status::text AS status, s.base_salary_minor, s.currency, ${LAST_ACTIVE_EXPR},
              s.bank_details, s.upi_id, s.photo_storage_key, s.revision, s.created_at, s.updated_at, b.name AS branch_name
         FROM public.admin_staff s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
        WHERE s.library_id = $1::uuid AND s.id = $2::uuid AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL`,
      [libraryId, id, branchId ?? null],
    )) as AdminStaffSqlRow[];
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    return mapAdminStaffRowToDomain(rows[0]!);
  }

  /** Finds an active branch name when the branch belongs to the tenant library. */
  async findBranchName(manager: EntityManager, libraryId: string, branchId: string): Promise<string | null | undefined> {
    const rows = (await manager.query(
      `SELECT name FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL AND UPPER(COALESCE(status::text, 'ACTIVE')) = 'ACTIVE'`,
      [branchId, libraryId],
    )) as Array<{ name: string | null }>;
    return rows.length > 0 ? (rows[0]!.name ?? null) : undefined;
  }

  /** Checks for active non-deleted username/email duplicates inside the tenant library (matching partial unique indexes). */
  async hasDuplicateStaff(manager: EntityManager, libraryId: string, username: string, email: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_staff
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND (LOWER(username) = LOWER($2) OR LOWER(email) = LOWER($3))
        LIMIT 1`,
      [libraryId, username, email],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Locks an active staff row FOR UPDATE scoped to library and optional branch. */
  async findStaffForUpdate(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<{
    id: string; branch_id: string; master_user_id: string | null; name: string; username: string;
    email: string; phone: string; role_label: string; status: string;
    base_salary_minor: string; currency: string; bank_details: Record<string, unknown> | null;
    revision?: number;
  } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, master_user_id::text AS master_user_id,
              name, username, email, phone, role_label, status::text AS status,
              base_salary_minor::text AS base_salary_minor, currency, bank_details, revision
         FROM public.admin_staff
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{
      id: string; branch_id: string; master_user_id: string | null; name: string; username: string;
      email: string; phone: string; role_label: string; status: string;
      base_salary_minor: string; currency: string; bank_details: Record<string, unknown> | null;
      revision?: number;
    }>;
    return rows[0] ?? null;
  }
}
