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
      `SELECT id, payload, updated_at
       FROM public.superadmin_communication_notices_records
       WHERE deleted_at IS NULL
       ORDER BY updated_at DESC
       LIMIT $1`,
      [safeLimit],
    )) as Array<{ id: string; payload: Record<string, unknown>; updated_at: Date | string }>;

    const items: AdminSettingsSupportAnnouncementDomain[] = [];
    for (const row of rows) {
      const p = row.payload ?? {};
      const status = typeof p.status === 'string' ? p.status.toUpperCase() : 'ACTIVE';
      if (status === 'ARCHIVED' || status === 'DELETED' || status === 'DRAFT') continue;
      const validTillRaw = typeof p.validTill === 'string' ? p.validTill.slice(0, 10) : null;
      const title = typeof p.title === 'string' && p.title.trim() ? p.title.trim() : 'Platform Notice';
      const message = typeof p.message === 'string'
        ? p.message
        : typeof p.body === 'string'
          ? p.body
          : typeof p.content === 'string'
            ? p.content
            : '';
      const publishedRaw = p.publishedAt ?? p.createdAt ?? row.updated_at;
      const publishedAt = publishedRaw instanceof Date ? publishedRaw.toISOString() : String(publishedRaw ?? '');
      items.push({
        id: row.id,
        title,
        message,
        priority: typeof p.priority === 'string' ? p.priority : 'STANDARD',
        category: typeof p.category === 'string' ? p.category : 'Operational Bulletin',
        publishedAt,
        validTill: validTillRaw,
      });
    }
    return items;
  }
}
