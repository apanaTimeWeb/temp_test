// RESPONSIBILITY: Read repository for TENANT_DB admin_shifts (Rule 7, 39A).
// FLOW: AdminShiftsManagementService -> AdminShiftsManagementReadRepository -> PostgreSQL (admin_shifts, branches)

import { Injectable } from '@nestjs/common';

import {
  AdminShiftsManagementMapper,
  type AdminShiftDbRow,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

@Injectable()
export class AdminShiftsManagementReadRepository {
  constructor(private readonly mapper: AdminShiftsManagementMapper) {}

  /**
   * [Scope: TENANT_DB] Lists active shifts for tenant (optionally filtered by branchId) with bounded pagination.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 100,
    offset = 0,
  ): Promise<{ items: AdminShiftsManagementDomain[]; total: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND branch_id = $2::uuid' : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.admin_shifts
       WHERE library_id = $1::uuid${branchClause} AND deleted_at IS NULL`,
      baseParams,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = baseParams.length + 1;
    const offsetIdx = baseParams.length + 2;
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, start_time, end_time,
              monthly_price_minor::text AS monthly_fee_minor, currency, capacity,
              CASE WHEN active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, created_at
       FROM public.admin_shifts
       WHERE library_id = $1::uuid${branchClause} AND deleted_at IS NULL
       ORDER BY start_time ASC, name ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as AdminShiftDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Checks if branch exists for tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Checks if any active member is currently assigned to the shift.
   */
  async hasActiveMembers(manager: EntityManager, libraryId: string, shiftId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS found
       FROM public.admin_members
       WHERE library_id = $1::uuid AND shift_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, shiftId],
    )) as Array<{ found: number }>;
    return Boolean(rows[0]);
  }
}
