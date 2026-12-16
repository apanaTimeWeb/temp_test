// RESPONSIBILITY: Read repository for TENANT_DB admin_support_tickets (Rule 7, 39A).
// FLOW: AdminSettingsSupportService -> AdminSettingsSupportReadRepository -> PostgreSQL (admin_support_tickets, branches)

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsSupportMapper,
  type AdminSupportTicketDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsSupportAnnouncementDomain,
  AdminSettingsSupportTicketDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';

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

  /**
   * [Scope: MASTER_DB] Lists active platform announcements published for tenant admins.
   */
  async listAnnouncements(manager: EntityManager, limit = 25): Promise<AdminSettingsSupportAnnouncementDomain[]> {
    const safeLimit = Math.min(50, Math.max(1, limit));
    const rows = (await manager.query(
      `SELECT id, title, message, valid_till, status, priority, category, created_at, updated_at
       FROM public.superadmin_communication_notices_records
       WHERE deleted_at IS NULL
       ORDER BY updated_at DESC
       LIMIT $1`,
      [safeLimit],
    )) as Array<{
      id: string;
      title?: string | null;
      message?: string | null;
      valid_till?: string | null;
      status?: string | null;
      priority?: string | null;
      category?: string | null;
      created_at?: Date | string | null;
      updated_at: Date | string;
    }>;

    const items: AdminSettingsSupportAnnouncementDomain[] = [];
    for (const row of rows) {
      const status = typeof row.status === 'string' ? row.status.toUpperCase() : 'ACTIVE';
      if (status === 'ARCHIVED' || status === 'DELETED' || status === 'DRAFT') continue;
      const validTillRaw = typeof row.valid_till === 'string' && row.valid_till.trim() ? row.valid_till.slice(0, 10) : null;
      const title = typeof row.title === 'string' && row.title.trim() ? row.title.trim() : 'Platform Notice';
      const message = typeof row.message === 'string' ? row.message : '';
      const publishedRaw = row.created_at ?? row.updated_at;
      const publishedAt = publishedRaw instanceof Date ? publishedRaw.toISOString() : String(publishedRaw ?? '');
      items.push({
        id: row.id,
        title,
        message,
        priority: typeof row.priority === 'string' && row.priority.trim() ? row.priority : 'STANDARD',
        category: typeof row.category === 'string' && row.category.trim() ? row.category : 'Operational Bulletin',
        publishedAt,
        validTill: validTillRaw,
      });
    }
    return items;
  }
}
