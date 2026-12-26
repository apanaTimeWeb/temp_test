// RESPONSIBILITY: Write repository for TENANT_DB admin_support_tickets, audit_logs, and outbox_events (Rule 7, 99).
// FLOW: AdminSettingsSupportService -> AdminSettingsSupportWriteRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SETTINGS_SUPPORT_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import { AdminSettingsSupportNotFoundException, AdminSettingsSupportTransactionFailedException } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';
import type { ValidatedAdminSupportAttachment } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-attachment.helper.js';
import {
  AdminSettingsSupportMapper,
  mapAdminPriorityToSuperadmin,
  normalizeAdminCategoryForSuperadmin,
  type AdminSupportTicketDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import type {
  AdminSettingsSupportAuditInput,
  AdminSettingsSupportOutboxInput,
  CreateSupportTicketInput,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-types/admin-settings-support.types.js';

@Injectable()
export class AdminSettingsSupportWriteRepository {
  constructor(private readonly mapper: AdminSettingsSupportMapper) {}

  /** [Scope: TENANT_DB] Creates a support ticket and mirrors it to Superadmin support inbox atomically. */
  async createTicket(manager: EntityManager, input: CreateSupportTicketInput): Promise<AdminSettingsSupportTicketDomain> {
    const ticketId = randomUUID();
    const superadminTicketId = randomUUID();
    const ticketCode = `SUP-${randomBytes(5).toString('hex').toUpperCase()}`;
    const upper = input.priority.trim().toUpperCase();
    const normalizedPriority = upper === 'CRITICAL' ? 'URGENT' : upper;
    const normalizedCategory = input.category.trim().toUpperCase() || 'OTHER';
    const saPriority = mapAdminPriorityToSuperadmin(normalizedPriority);
    const saCategory = normalizeAdminCategoryForSuperadmin(normalizedCategory);

    const libRows = (await manager.query(
      `SELECT name, contact_email, contact_phone FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [input.libraryId],
    )) as Array<{ name?: string; contact_email?: string | null; contact_phone?: string | null }>;
    const creatorRows = input.createdByUserId ? ((await manager.query(
      `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Library Admin') AS display_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [input.createdByUserId],
    )) as Array<{ display_name?: string }>) : [];
    const createdByName = String(creatorRows[0]?.display_name ?? '').trim() || 'Library Admin';
    const tenantName = String(libRows[0]?.name ?? '').trim() || 'Library Tenant';
    const contactValue = String(libRows[0]?.contact_email ?? libRows[0]?.contact_phone ?? '').trim() || '';

    await manager.query(
      `INSERT INTO public.superadmin_support_tickets_records (
         id, library_id, tenant_name, category, priority, subject, description,
         contact, status, assigned_to, replies, has_attachment, sla_breach, created_at, updated_at, deleted_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7,
         $8, 'Open', '', 0, false, false, NOW(), NOW(), NULL
       )
       ON CONFLICT (id) DO NOTHING`,
      [superadminTicketId, input.libraryId, tenantName, saCategory, saPriority, input.subject, input.description, contactValue],
    );

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_support_tickets
        (id, library_id, branch_id, superadmin_ticket_id, ticket_code, category, subject, description, priority, status, replies_count, created_by_user_id, created_by_name, created_by_role)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7, $8, $9::text::public.admin_support_tickets_priority_enum, 'OPEN'::public.admin_support_tickets_status_enum, 0, $10::uuid, $11, $12)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, ticket_code, category, subject, description, priority::text AS priority, status::text AS status, replies_count, superadmin_ticket_id::text AS superadmin_ticket_id, messages, resolution_notes, attachment_name, attachment_mime, attachment_size_bytes, created_by_user_id::text AS created_by_user_id, created_by_name, created_by_role, created_at`,
      [ticketId, input.libraryId, input.branchId, superadminTicketId, ticketCode, normalizedCategory, input.subject, input.description, normalizedPriority, input.createdByUserId ?? null, createdByName, input.createdByRole ?? 'ADMIN'],
    )) as AdminSupportTicketDbRow[];

    if (!rows[0]) throw new AdminSettingsSupportTransactionFailedException();
    return this.mapper.toDomain(rows[0]);
  }

  /** Writes an audit log record in public.audit_logs within the active transaction. */
  async writeAuditLog(manager: EntityManager, input: AdminSettingsSupportAuditInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, new_value)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'SUPPORT_TICKET', $6, $7::uuid, $8, $9::jsonb)`,
      [
        randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
        input.resourceId, input.requestId, input.reason, JSON.stringify(input.newValue),
      ],
    );
  }

  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  async writeOutboxEvent(manager: EntityManager, input: AdminSettingsSupportOutboxInput): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SETTINGS_SUPPORT_EVENT_SCHEMA_VERSION],
    );
  }

  /** [Scope: TENANT_DB] Attaches validated file metadata and syncs attachment preview to Superadmin inbox atomically. */
  async attachFileToTicket(
    manager: EntityManager,
    libraryId: string,
    ticketId: string,
    branchId: string | undefined,
    meta: ValidatedAdminSupportAttachment,
  ): Promise<{ ticket: AdminSettingsSupportTicketDomain; previousStorageKey: string | null }> {
    const existingRows = (await manager.query(
      `SELECT id::text AS id, superadmin_ticket_id::text AS superadmin_ticket_id, attachment_storage_key
         FROM public.admin_support_tickets
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        LIMIT 1 FOR UPDATE`,
      [libraryId, ticketId, branchId ?? null],
    )) as Array<{ id: string; superadmin_ticket_id: string | null; attachment_storage_key: string | null }>;
    const existing = existingRows[0];
    if (!existing) throw new AdminSettingsSupportNotFoundException();
    const updatedRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_support_tickets
          SET attachment_storage_key = $3, attachment_name = $4, attachment_mime = $5,
              attachment_size_bytes = $6, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                  ticket_code, category, subject, description, priority::text AS priority, status::text AS status,
                  replies_count, superadmin_ticket_id::text AS superadmin_ticket_id, messages, resolution_notes,
                  attachment_name, attachment_mime, attachment_size_bytes, created_by_user_id::text AS created_by_user_id, created_by_name, created_by_role, created_at`,
      [libraryId, ticketId, meta.storageKey, meta.displayName, meta.mimeType, meta.sizeBytes],
    )) as AdminSupportTicketDbRow[];
    if (!updatedRows[0]) throw new AdminSettingsSupportTransactionFailedException();
    if (existing.superadmin_ticket_id) {
      const entry = JSON.stringify([{ name: meta.displayName, mimeType: meta.mimeType, sizeBytes: meta.sizeBytes, uploadedAt: new Date().toISOString() }]);
      await manager.query(
        `UPDATE public.superadmin_support_tickets_records
            SET has_attachment = true,
                attachments_list = CASE WHEN jsonb_typeof(attachments_list) = 'array' THEN attachments_list || $2::jsonb ELSE $2::jsonb END,
                updated_at = NOW()
          WHERE id = $1 AND library_id = $3 AND deleted_at IS NULL`,
        [existing.superadmin_ticket_id, entry, libraryId],
      );
    }
    return { ticket: this.mapper.toDomain(updatedRows[0]), previousStorageKey: existing.attachment_storage_key };
  }

  /** [Scope: TENANT_DB] Appends an admin reply to the ticket thread and mirrors it to Superadmin inbox atomically. */
  async addReplyToTicket(
    manager: EntityManager,
    libraryId: string,
    ticketId: string,
    branchId: string | undefined,
    actorId: string,
    message: string,
  ): Promise<AdminSettingsSupportTicketDomain> {
    const existingRows = (await manager.query(
      `SELECT id::text AS id, superadmin_ticket_id::text AS superadmin_ticket_id, status::text AS status
         FROM public.admin_support_tickets
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        LIMIT 1 FOR UPDATE`,
      [libraryId, ticketId, branchId ?? null],
    )) as Array<{ id: string; superadmin_ticket_id: string | null; status: string }>;
    const existing = existingRows[0];
    if (!existing) throw new AdminSettingsSupportNotFoundException();
    const senderRows = (await manager.query(
      `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Library Admin') AS display_name
         FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<{ display_name?: string }>;
    const sender = String(senderRows[0]?.display_name ?? '').trim() || 'Library Admin';
    const entry = JSON.stringify([{
      id: randomUUID(), role: 'library_admin', sender, text: message, timestamp: new Date().toISOString(),
    }]);
    const updatedRows = extractReturningRows(await manager.query(
      `UPDATE public.admin_support_tickets
          SET messages = CASE WHEN jsonb_typeof(messages) = 'array' THEN messages || $3::jsonb ELSE $3::jsonb END,
              replies_count = COALESCE(replies_count, 0) + 1,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                  ticket_code, category, subject, description, priority::text AS priority, status::text AS status,
                  replies_count, superadmin_ticket_id::text AS superadmin_ticket_id, messages, resolution_notes,
                  attachment_name, attachment_mime, attachment_size_bytes, created_by_user_id::text AS created_by_user_id, created_by_name, created_by_role, created_at`,
      [libraryId, ticketId, entry],
    )) as AdminSupportTicketDbRow[];
    if (!updatedRows[0]) throw new AdminSettingsSupportTransactionFailedException();
    if (existing.superadmin_ticket_id) {
      await manager.query(
        `UPDATE public.superadmin_support_tickets_records
            SET replies = COALESCE(replies, 0) + 1,
                messages = CASE WHEN jsonb_typeof(messages) = 'array' THEN messages || $2::jsonb ELSE $2::jsonb END,
                updated_at = NOW()
          WHERE id = $1 AND library_id = $3 AND deleted_at IS NULL`,
        [existing.superadmin_ticket_id, entry, libraryId],
      );
    }
    return this.mapper.toDomain(updatedRows[0]);
  }
}
