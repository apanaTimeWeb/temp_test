// RESPONSIBILITY: Read repository for TENANT_DB admin_support_tickets and MASTER_DB platform announcements (Rule 7, 39A).
// FLOW: AdminSettingsSupportService -> AdminSettingsSupportReadRepository -> PostgreSQL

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
import type { AdminSupportAnnouncementDbRow } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-types/admin-settings-support.types.js';

const TICKET_SELECT = `id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  ticket_code, category, subject, description, priority::text AS priority, status::text AS status,
  replies_count, superadmin_ticket_id::text AS superadmin_ticket_id, messages, resolution_notes,
  attachment_name, attachment_mime, attachment_size_bytes,
  created_by_user_id::text AS created_by_user_id, created_by_name, created_by_role, created_at`;

@Injectable()
export class AdminSettingsSupportReadRepository {
  constructor(private readonly mapper: AdminSettingsSupportMapper) {}

  /** [Scope: TENANT_DB] Lists support tickets for a tenant with deterministic ordering and pagination. */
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
      `SELECT ${TICKET_SELECT}
       FROM public.admin_support_tickets
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY created_at DESC, id DESC
       LIMIT $3 OFFSET $4`,
      [libraryId, branchId ?? null, limit, offset],
    )) as AdminSupportTicketDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /** [Scope: TENANT_DB] Finds a single support ticket scoped to the tenant and optional branch. */
  async findById(
    manager: EntityManager,
    libraryId: string,
    ticketId: string,
    branchId?: string,
  ): Promise<AdminSettingsSupportTicketDomain | null> {
    const rows = (await manager.query(
      `SELECT ${TICKET_SELECT}
       FROM public.admin_support_tickets
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, ticketId, branchId ?? null],
    )) as AdminSupportTicketDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Verifies branch ownership for the tenant. */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /** [Scope: MASTER_DB] Lists active, unexpired IN_APP platform announcements targeted to ADMIN role for this library. */
  async listAnnouncements(
    manager: EntityManager,
    libraryId: string,
    limit = 25,
  ): Promise<AdminSettingsSupportAnnouncementDomain[]> {
    const safeLimit = Math.min(50, Math.max(1, limit));
    const defaultTimezone = 'Asia/Kolkata';
    const rows = (await manager.query(
      `SELECT id, title, message, valid_till, status, priority, category, created_at, updated_at
       FROM public.superadmin_communication_notices_records
       WHERE deleted_at IS NULL
         AND UPPER(COALESCE(status, 'ACTIVE')) NOT IN ('ARCHIVED', 'DELETED', 'DRAFT', 'EXPIRED')
         AND COALESCE(delivery_channels, '["IN_APP"]'::jsonb) @> '["IN_APP"]'::jsonb
         AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
         AND (
           NULLIF(BTRIM(COALESCE(valid_till, '')), '') IS NULL
           OR (
             valid_till ~ '^\\d{4}-\\d{2}-\\d{2}'
             AND SUBSTRING(valid_till FROM 1 FOR 10)::date >= (
               NOW() AT TIME ZONE COALESCE(
                 (SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1),
                 $3::text
               )
             )::date
           )
         )
         AND (
           COALESCE(audience_scope, 'ALL_LIBRARIES') = 'ALL_LIBRARIES'
           OR COALESCE(target_library_ids, '[]'::jsonb) @> jsonb_build_array($2::text)
         )
       ORDER BY updated_at DESC, id DESC
       LIMIT $1`,
      [safeLimit, libraryId, defaultTimezone],
    )) as AdminSupportAnnouncementDbRow[];
    return rows.map((row) => this.mapper.toAnnouncementDomain(row));
  }

  /** [Scope: TENANT_DB] Returns private attachment metadata for a tenant-scoped ticket (never exposed in API JSON). */
  async getAttachmentMeta(
    manager: EntityManager,
    libraryId: string,
    ticketId: string,
    branchId?: string,
  ): Promise<{ storageKey: string; displayName: string; mimeType: string; sizeBytes: number } | null> {
    const rows = (await manager.query(
      `SELECT attachment_storage_key, attachment_name, attachment_mime, attachment_size_bytes
       FROM public.admin_support_tickets
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, ticketId, branchId ?? null],
    )) as Array<{ attachment_storage_key: string | null; attachment_name: string | null; attachment_mime: string | null; attachment_size_bytes: number | null }>;
    const row = rows[0];
    if (!row?.attachment_storage_key || !row.attachment_mime) return null;
    return {
      storageKey: row.attachment_storage_key,
      displayName: row.attachment_name ?? 'attachment',
      mimeType: row.attachment_mime,
      sizeBytes: Number(row.attachment_size_bytes ?? 0),
    };
  }
}
