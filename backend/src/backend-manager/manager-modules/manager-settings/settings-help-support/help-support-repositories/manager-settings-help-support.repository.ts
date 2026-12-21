// RESPONSIBILITY: Parameterized SQL repository for support tickets and announcements with enum casts, audit, and outbox.
// FLOW: ManagerSettingsHelpSupportService -> ManagerSettingsHelpSupportRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerSettingsHelpSupportForbiddenException,
  ManagerSettingsHelpSupportNotFoundException,
  ManagerSettingsHelpSupportValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';
import {
  recordSupportTicketCreatedAuditAndOutbox,
  resolveSupportBusinessDate,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-audit.helper.js';
import {
  assertSupportBranchBelongsToLibrary,
  normalizeTicketPriority,
  normalizeTicketStatus,
  sanitizeSupportText,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type {
  CreateManagerSupportTicketDto,
  ManagerHelpSupportQueryDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import type { ValidatedSupportAttachment } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-attachment.helper.js';
import type { ManagerHelpSupportActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-types/manager-settings-help-support.types.js';

/** [Scope: TENANT_DB] Repository for manager support tickets and announcements. */
@Injectable()
export class ManagerSettingsHelpSupportRepository {
  async listTickets(
    manager: EntityManager,
    libraryId: string,
    query: ManagerHelpSupportQueryDto,
    scopedBranchId?: string,
  ): Promise<{ items: ManagerSupportTicketDomain[]; total: number; page: number; limit: number }> {
    if (scopedBranchId) await assertSupportBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
    const status = normalizeTicketStatus(query.status);

    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (scopedBranchId) {
      params.push(scopedBranchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}::public.admin_support_tickets_status_enum`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_support_tickets WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT id, branch_id AS "branchId", COALESCE(ticket_code, '') AS "ticketCode",
              category, subject, description, replies_count AS "repliesCount",
              priority, status, created_at::text AS "createdAt",
              attachment_name AS "attachmentName", attachment_mime AS "attachmentMime",
              attachment_size_bytes AS "attachmentSizeBytes"
         FROM public.admin_support_tickets
        WHERE ${where}
        ORDER BY created_at DESC, id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit],
    )) as ManagerSupportTicketDomain[];

    return { items: rows, total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  async getTicketById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    scopedBranchId?: string,
  ): Promise<ManagerSupportTicketDomain> {
    const rows = (await manager.query(
      `SELECT id, branch_id AS "branchId", COALESCE(ticket_code, '') AS "ticketCode",
              category, subject, description, replies_count AS "repliesCount",
              priority, status, created_at::text AS "createdAt",
              attachment_name AS "attachmentName", attachment_mime AS "attachmentMime",
              attachment_size_bytes AS "attachmentSizeBytes"
         FROM public.admin_support_tickets
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, id],
    )) as ManagerSupportTicketDomain[];

    const ticket = rows[0];
    if (!ticket) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
    if (scopedBranchId && ticket.branchId !== scopedBranchId) {
      throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch support ticket access denied');
    }
    return ticket;
  }

  async createTicket(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerSupportTicketDto,
    scopedBranchId: string | undefined,
    actor: ManagerHelpSupportActorContext,
  ): Promise<ManagerSupportTicketDomain> {
    let branchId = scopedBranchId ?? null;
    if (branchId) {
      await assertSupportBranchBelongsToLibrary(manager, libraryId, branchId);
    } else {
      const settingsRows = (await manager.query(
        `SELECT branch_id FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ branch_id: string }>;
      branchId = settingsRows[0]?.branch_id ?? null;
    }
    if (!branchId) {
      const branchRows = (await manager.query(
        `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ id: string }>;
      branchId = branchRows[0]?.id ?? null;
    }
    if (!branchId) throw new ManagerSettingsHelpSupportNotFoundException('No active branch found for support ticket');

    const category = sanitizeSupportText(dto.category, 64);
    const subject = sanitizeSupportText(dto.subject, 180);
    const description = sanitizeSupportText(dto.description, 2000);
    if (!category || !subject || !description) {
      throw new ManagerSettingsHelpSupportValidationException('Category, subject, and description are required');
    }
    const priority = normalizeTicketPriority(dto.priority);
    const id = randomUUID();
    const superadminTicketId = randomUUID();
    const ticketCode = `TKT-${randomUUID().slice(0, 8).toUpperCase()}`;
    const saPriority =
      priority === 'URGENT'
        ? 'Critical'
        : priority === 'HIGH'
          ? 'High'
          : priority === 'LOW'
            ? 'Low'
            : 'Medium';

    const libRows = (await manager.query(
      `SELECT name FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ name?: string }>;
    const tenantName = String(libRows[0]?.name ?? '').trim() || 'Library Tenant';

    await manager.query(
      `INSERT INTO public.superadmin_support_tickets_records (
         id, library_id, tenant_name, category, priority, subject, description,
         contact, status, assigned_to, replies, has_attachment, sla_breach, created_at, updated_at, deleted_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7,
         $8, 'Open', '', 0, false, false, NOW(), NOW(), NULL
       )
       ON CONFLICT (id) DO NOTHING`,
      [superadminTicketId, libraryId, tenantName, category, saPriority, subject, description, ticketCode],
    );

    await manager.query(
      `INSERT INTO public.admin_support_tickets (
         id, library_id, branch_id, superadmin_ticket_id, ticket_code, category, subject, description, replies_count, priority, status
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7, $8, 0,
         $9::public.admin_support_tickets_priority_enum,
         'OPEN'::public.admin_support_tickets_status_enum
       )`,
      [id, libraryId, branchId, superadminTicketId, ticketCode, category, subject, description, priority],
    );
    await recordSupportTicketCreatedAuditAndOutbox(manager, {
      actor, libraryId, branchId, ticketId: id, ticketCode, category, priority,
    });
    return this.getTicketById(manager, libraryId, id, branchId);
  }

  async listAnnouncements(
    manager: EntityManager,
    libraryId: string,
    query: ManagerHelpSupportQueryDto,
    scopedBranchId?: string,
  ): Promise<{ items: ManagerSupportAnnouncementDomain[]; total: number; page: number; limit: number }> {
    if (scopedBranchId) await assertSupportBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
    const businessDate = await resolveSupportBusinessDate(manager, libraryId);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));

    const params: unknown[] = [libraryId, businessDate];
    const branchFilter = scopedBranchId ? ` AND branch_id = $3::uuid` : '';
    if (scopedBranchId) params.push(scopedBranchId);

    const where = `library_id = $1::uuid AND deleted_at IS NULL AND valid_till >= $2::date${branchFilter}`;
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_notices WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT id, title, message, priority, created_at::text AS "createdAt"
         FROM public.admin_notices
        WHERE ${where}
        ORDER BY created_at DESC, id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit],
    )) as ManagerSupportAnnouncementDomain[];

    return { items: rows, total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  async attachFileToTicket(
    manager: EntityManager,
    libraryId: string,
    ticketId: string,
    scopedBranchId: string | undefined,
    meta: ValidatedSupportAttachment,
  ): Promise<{ ticket: ManagerSupportTicketDomain; previousStorageKey: string | null }> {
    const existingRows = (await manager.query(
      `SELECT id, branch_id AS "branchId", superadmin_ticket_id::text AS "superadminTicketId",
              attachment_storage_key AS "previousStorageKey"
         FROM public.admin_support_tickets
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        LIMIT 1 FOR UPDATE`,
      [libraryId, ticketId],
    )) as Array<{ id: string; branchId: string; superadminTicketId: string | null; previousStorageKey: string | null }>;
    const existing = existingRows[0];
    if (!existing) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
    if (scopedBranchId && existing.branchId !== scopedBranchId) {
      throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch support ticket access denied');
    }

    await manager.query(
      `UPDATE public.admin_support_tickets
          SET attachment_storage_key = $3, attachment_name = $4,
              attachment_mime = $5, attachment_size_bytes = $6,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, ticketId, meta.storageKey, meta.displayName, meta.mimeType, meta.sizeBytes],
    );

    if (existing.superadminTicketId) {
      const attachmentEntry = JSON.stringify([
        { name: meta.displayName, mimeType: meta.mimeType, sizeBytes: meta.sizeBytes, uploadedAt: new Date().toISOString() },
      ]);
      await manager.query(
        `UPDATE public.superadmin_support_tickets_records
            SET has_attachment = true, attachments_list = $2::jsonb, updated_at = NOW()
          WHERE id = $1 AND deleted_at IS NULL`,
        [existing.superadminTicketId, attachmentEntry],
      );
    }

    return {
      ticket: await this.getTicketById(manager, libraryId, ticketId, scopedBranchId),
      previousStorageKey: existing.previousStorageKey,
    };
  }

  async getTicketAttachmentMeta(
    manager: EntityManager,
    libraryId: string,
    ticketId: string,
    scopedBranchId?: string,
  ): Promise<ValidatedSupportAttachment> {
    const rows = (await manager.query(
      `SELECT branch_id AS "branchId", attachment_storage_key AS "storageKey",
              attachment_name AS "displayName", attachment_mime AS "mimeType",
              attachment_size_bytes AS "sizeBytes"
         FROM public.admin_support_tickets
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, ticketId],
    )) as Array<{
      branchId: string;
      storageKey: string | null;
      displayName: string | null;
      mimeType: string | null;
      sizeBytes: number | null;
    }>;
    const row = rows[0];
    if (!row) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
    if (scopedBranchId && row.branchId !== scopedBranchId) {
      throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch support ticket access denied');
    }
    if (!row.storageKey || !row.mimeType) {
      throw new ManagerSettingsHelpSupportNotFoundException('Support ticket has no attachment');
    }
    return {
      storageKey: row.storageKey,
      displayName: row.displayName ?? 'attachment',
      mimeType: row.mimeType,
      sizeBytes: Number(row.sizeBytes ?? 0),
    };
  }
}
