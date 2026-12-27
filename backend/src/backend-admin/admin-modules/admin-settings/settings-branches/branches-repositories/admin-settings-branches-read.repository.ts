// RESPONSIBILITY: Read repository for TENANT_DB admin_branch_settings with type-safe status cast and deterministic sorting.
// FLOW: AdminSettingsBranchesService -> AdminSettingsBranchesReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsBranchesMapper,
  type AdminSettingsBranchDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsBranchDomain } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-domain/admin-settings-branches.domain.js';

@Injectable()
export class AdminSettingsBranchesReadRepository {
  constructor(private readonly mapper: AdminSettingsBranchesMapper) {}

  /** Lists branch settings for a library/tenant with SQL-level branch scoping and deterministic sorting. */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 100,
    offset = 0,
  ): Promise<{ items: AdminSettingsBranchDomain[]; total: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND b.id = $2::uuid' : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.branches b WHERE b.library_id = $1::uuid${branchClause} AND b.deleted_at IS NULL`,
      baseParams,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT b.id::text AS id,
              b.library_id::text AS library_id,
              b.id::text AS branch_id,
              b.name,
              b.code,
              b.city,
              COALESCE(abs.address_override, b.address) AS address,
              COALESCE(abs.support_phone, b.phone) AS phone,
              COALESCE(abs.support_email, b.email) AS email,
              abs.manager_name,
              COALESCE(abs.timing_label, b.working_hours) AS timing_label,
              COALESCE(abs.total_capacity, b.capacity, 0) AS total_capacity,
              COALESCE(abs.locker_capacity, 0) AS locker_capacity,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = b.library_id AND s.branch_id = b.id AND s.deleted_at IS NULL) AS active_seat_count,
              (SELECT COUNT(*)::int FROM public.admin_lockers lk WHERE lk.library_id = b.library_id AND lk.branch_id = b.id AND lk.deleted_at IS NULL) AS active_locker_count,
              CASE
                WHEN abs.status IS NOT NULL THEN abs.status::text
                WHEN lower(b.status) = 'active' THEN 'ACTIVE'
                ELSE 'INACTIVE'
              END AS status,
              COALESCE(abs.updated_at, b.updated_at) AS updated_at
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings abs
           ON abs.branch_id = b.id AND abs.library_id = b.library_id AND abs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid${branchClause} AND b.deleted_at IS NULL
        ORDER BY b.created_at ASC, b.id ASC
        LIMIT $${baseParams.length + 1} OFFSET $${baseParams.length + 2}`,
      [...baseParams, limit, offset],
    )) as AdminSettingsBranchDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /** Verifies that a branch exists and belongs to the tenant. */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /** Lists active staff accounts eligible for branch manager assignment (scoped strictly to tenant). */
  async listManagerOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<Array<{ id: string; name: string; roleLabel: string | null; branchId: string; status: string }>> {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const orderClause = branchId
      ? 'ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC, LOWER(name) ASC, id ASC'
      : 'ORDER BY LOWER(name) ASC, id ASC';
    const rows = (await manager.query(
      `SELECT id::text AS id, name, role_label, branch_id::text AS branch_id, status::text AS status
         FROM public.admin_staff
        WHERE library_id = $1::uuid
          AND deleted_at IS NULL
          AND UPPER(status::text) = 'ACTIVE'
        ${orderClause}
        LIMIT 200`,
      params,
    )) as Array<{ id: string; name: string; role_label: string | null; branch_id: string; status: string }>;
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      roleLabel: r.role_label ?? null,
      branchId: r.branch_id,
      status: r.status,
    }));
  }

  /** Locks existing branch settings row for atomic audit snapshot diff inside a transaction. */
  async findSettingsForUpdate(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
  ): Promise<{ status?: string; total_capacity?: number; locker_capacity?: number; manager_name?: string | null; timing_label?: string | null } | null> {
    const rows = (await manager.query(
      `SELECT status::text AS status, total_capacity, locker_capacity, manager_name, timing_label
         FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        LIMIT 1 FOR UPDATE`,
      [libraryId, branchId],
    )) as Array<{ status?: string; total_capacity?: number; locker_capacity?: number; manager_name?: string | null; timing_label?: string | null }>;
    return rows[0] ?? null;
  }
}
