// RESPONSIBILITY: Read repository for TENANT_DB admin_support_tickets (Rule 7, 39A).
// FLOW: Service -> Repository -> TenantDB
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import {
  AdminSettingsSupportMapper,
  type AdminSupportTicketDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';

@Injectable()
export class AdminSettingsSupportReadRepository {
  constructor(private readonly mapper: AdminSettingsSupportMapper) {}

  /**
   * [Scope: TENANT_DB] Lists support tickets for a tenant.
   */
  async listByGymId(manager: EntityManager, gymId: string, branchId?: string): Promise<AdminSettingsSupportTicketDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
              ticket_code, category, subject, description, priority, status, replies_count,
              superadmin_ticket_id::text AS superadmin_ticket_id, created_at
       FROM public.admin_support_tickets
       WHERE gym_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 100`,
      [gymId, branchId ?? null],
    )) as AdminSupportTicketDbRow[];

    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Finds a single support ticket scoped to the tenant.
   */
  async findById(manager: EntityManager, gymId: string, ticketId: string, branchId?: string): Promise<AdminSettingsSupportTicketDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
              ticket_code, category, subject, description, priority, status, replies_count,
              superadmin_ticket_id::text AS superadmin_ticket_id, created_at
       FROM public.admin_support_tickets
       WHERE gym_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       LIMIT 1`,
      [gymId, ticketId, branchId ?? null],
    )) as AdminSupportTicketDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Verifies branch ownership for the tenant.
   */
  async branchExists(manager: EntityManager, gymId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [gymId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
