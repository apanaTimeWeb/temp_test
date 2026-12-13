// RESPONSIBILITY: Read repository for TENANT_DB admin_support_tickets (Rule 7, 39A).
// FLOW: AdminSettingsSupportService -> AdminSettingsSupportReadRepository -> PostgreSQL (admin_support_tickets, branches)

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsSupportMapper,
  type AdminSupportTicketDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';

@Injectable()
export class AdminSettingsSupportReadRepository {
  constructor(private readonly mapper: AdminSettingsSupportMapper) {}

  /**
   * [Scope: TENANT_DB] Lists support tickets for a tenant with bounded pagination.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminSettingsSupportTicketDomain[]; total: number }> {
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.admin_support_tickets
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL`,
      [libraryId, branchId ?? null],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
              ticket_code, category, subject, description, priority, status, replies_count,
              superadmin_ticket_id::text AS superadmin_ticket_id, created_at
       FROM public.admin_support_tickets
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [libraryId, branchId ?? null, limit, offset],
    )) as AdminSupportTicketDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Finds a single support ticket scoped to the tenant.
   */
  async findById(manager: EntityManager, libraryId: string, ticketId: string, branchId?: string): Promise<AdminSettingsSupportTicketDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
              ticket_code, category, subject, description, priority, status, replies_count,
              superadmin_ticket_id::text AS superadmin_ticket_id, created_at
       FROM public.admin_support_tickets
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, ticketId, branchId ?? null],
    )) as AdminSupportTicketDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Verifies branch ownership for the tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
