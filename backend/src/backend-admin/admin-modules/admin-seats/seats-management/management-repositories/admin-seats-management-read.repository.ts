// RESPONSIBILITY: Read repository for TENANT_DB admin_seats (Rule 7, 39A).
// FLOW: Service -> Repository -> TenantDB
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';
import {
  AdminSeatsManagementMapper,
  type AdminSeatDbRow,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';

@Injectable()
export class AdminSeatsManagementReadRepository {
  constructor(private readonly mapper: AdminSeatsManagementMapper) {}

  /**
   * [Scope: TENANT_DB] Lists physical seats for tenant/branch.
   */
  async listByGymId(manager: EntityManager, gymId: string, branchId?: string): Promise<AdminSeatsManagementDomain[]> {
    const rows = (await manager.query(
      branchId
        ? `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, seat_code, zone_label,
                  shift_id::text AS shift_id, status, maintenance_note,
                  last_maintenance_date::text AS last_maintenance_date, created_at
           FROM public.admin_seats
           WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
           ORDER BY seat_code ASC`
        : `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, seat_code, zone_label,
                  shift_id::text AS shift_id, status, maintenance_note,
                  last_maintenance_date::text AS last_maintenance_date, created_at
           FROM public.admin_seats
           WHERE gym_id = $1::uuid AND deleted_at IS NULL
           ORDER BY seat_code ASC`,
      branchId ? [gymId, branchId] : [gymId],
    )) as AdminSeatDbRow[];

    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Verifies branch exists for tenant.
   */
  async branchExists(manager: EntityManager, gymId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [gymId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
