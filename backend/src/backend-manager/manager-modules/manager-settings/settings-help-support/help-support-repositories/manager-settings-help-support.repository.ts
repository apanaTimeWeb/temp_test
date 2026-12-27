// RESPONSIBILITY: Parameterized SQL repository for manager support tickets and announcements with audit, outbox, and two-way sync.
// FLOW: ManagerSettingsHelpSupportService -> ManagerSettingsHelpSupportRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import {
  ManagerSettingsHelpSupportForbiddenException,
  ManagerSettingsHelpSupportNotFoundException,
  ManagerSettingsHelpSupportValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';
import { recordSupportTicketCreatedAuditAndOutbox } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-audit.helper.js';
import { listManagerAnnouncementsHelper } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-announcements.helper.js';
import {
  addManagerTicketReplyHelper,
  assertTicketWritableHelper,
  attachManagerTicketFileHelper,
  getManagerTicketAttachmentMetaHelper,
  updateManagerTicketStatusHelper,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-queries.helper.js';
import {
  mapManagerPriorityToSuperadmin,
  normalizeManagerCategoryForSuperadmin,
  sanitizeManagerTicketRow,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-sync.helper.js';
import {
  assertSupportBranchBelongsToLibrary,
  normalizeTicketPriority,
  normalizeTicketStatus,
  sanitizeSupportText,
  toSupportUuidOrNull,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSupportAnnouncementDomain, ManagerSupportTicketDomain } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type { CreateManagerSupportTicketDto, ManagerHelpSupportQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import type { ValidatedSupportAttachment } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-attachment.helper.js';
import type { ManagerHelpSupportActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-types/manager-settings-help-support.types.js';

const TICKET_COLS = `id, branch_id AS "branchId", COALESCE(ticket_code, '') AS "ticketCode", category, subject, description, replies_count AS "repliesCount", priority, status, created_at::text AS "createdAt", created_by_role AS "createdByRole", messages, resolution_notes AS "resolutionNotes", attachment_name AS "attachmentName", attachment_mime AS "attachmentMime", attachment_size_bytes AS "attachmentSizeBytes"`;

/** [Scope: TENANT_DB] Repository for manager support tickets and announcements. */
@Injectable()
export class ManagerSettingsHelpSupportRepository {
  async listTickets(
    manager: EntityManager, libraryId: string, query: ManagerHelpSupportQueryDto, scopedBranchId?: string,
  ): Promise<{ items: ManagerSupportTicketDomain[]; total: number; page: number; limit: number }> {
    if (scopedBranchId) await assertSupportBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(200, Math.max(1, Number(query.limit ?? 50)));
    const status = normalizeTicketStatus(query.status);
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (scopedBranchId) { params.push(scopedBranchId); where += ` AND (branch_id = $${params.length}::uuid OR created_by_role = 'SUPERADMIN')`; }
    if (status) { params.push(status); where += ` AND status = $${params.length}::public.admin_support_tickets_status_enum`; }
    const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_support_tickets WHERE ${where}`, params)) as Array<{ total: number }>;
    const rows = (await manager.query(
      `SELECT ${TICKET_COLS} FROM public.admin_support_tickets WHERE ${where} ORDER BY created_at DESC, id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit],
    )) as ManagerSupportTicketDomain[];
    return { items: rows.map(sanitizeManagerTicketRow), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  async getTicketById(
    manager: EntityManager, libraryId: string, id: string, scopedBranchId?: string,
  ): Promise<ManagerSupportTicketDomain> {
    const rows = (await manager.query(
      `SELECT ${TICKET_COLS} FROM public.admin_support_tickets WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, id],
    )) as ManagerSupportTicketDomain[];
    const ticket = rows[0];
    if (!ticket) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
    if (scopedBranchId && ticket.branchId !== scopedBranchId && ticket.createdByRole !== 'SUPERADMIN') {
      throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch support ticket access denied');
    }
    return sanitizeManagerTicketRow(ticket);
  }

  async createTicket(
    manager: EntityManager, libraryId: string, dto: CreateManagerSupportTicketDto, scopedBranchId: string | undefined, actor: ManagerHelpSupportActorContext,
  ): Promise<ManagerSupportTicketDomain> {
    let branchId = scopedBranchId ?? null;
    if (branchId) {
      await assertSupportBranchBelongsToLibrary(manager, libraryId, branchId);
    } else {
      const s = (await manager.query(`SELECT branch_id FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`, [libraryId])) as Array<{ branch_id: string }>;
      branchId = s[0]?.branch_id ?? null;
    }
    if (!branchId) {
      const b = (await manager.query(`SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`, [libraryId])) as Array<{ id: string }>;
      branchId = b[0]?.id ?? null;
    }
    if (!branchId) throw new ManagerSettingsHelpSupportNotFoundException('No active branch found for support ticket');

    const category = sanitizeSupportText(dto.category, 64);
    const subject = sanitizeSupportText(dto.subject, 180);
    const description = sanitizeSupportText(dto.description, 2000);
    if (!category || !subject || !description) throw new ManagerSettingsHelpSupportValidationException('Category, subject, and description are required');

    const priority = normalizeTicketPriority(dto.priority);
    const id = randomUUID();
    const superadminTicketId = randomUUID();
    const ticketCode = `TKT-${randomUUID().slice(0, 8).toUpperCase()}`;
    const libRows = (await manager.query(
      `SELECT name, contact_email, contact_phone FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ name?: string; contact_email?: string | null; contact_phone?: string | null }>;
    const tenantName = String(libRows[0]?.name ?? '').trim() || 'Library Tenant';
    const contactValue = String(libRows[0]?.contact_email ?? libRows[0]?.contact_phone ?? '').trim();

    await manager.query(
      `INSERT INTO public.superadmin_support_tickets_records (id, library_id, tenant_name, category, priority, subject, description, contact, status, assigned_to, replies, has_attachment, sla_breach, created_at, updated_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Open', '', 0, false, false, NOW(), NOW(), NULL) ON CONFLICT (id) DO NOTHING`,
      [superadminTicketId, libraryId, tenantName, normalizeManagerCategoryForSuperadmin(category), mapManagerPriorityToSuperadmin(priority), subject, description, contactValue],
    );
    const actorUuid = toSupportUuidOrNull(actor.actorId);
    const actorRows = actorUuid
      ? ((await manager.query(`SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Branch Manager') AS display_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorUuid])) as Array<{ display_name?: string }>)
      : [];
    const createdByName = String(actorRows[0]?.display_name ?? '').trim() || 'Branch Manager';
    await manager.query(
      `INSERT INTO public.admin_support_tickets (id, library_id, branch_id, superadmin_ticket_id, ticket_code, category, subject, description, replies_count, priority, status, created_by_user_id, created_by_name, created_by_role)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7, $8, 0, $9::public.admin_support_tickets_priority_enum, 'OPEN'::public.admin_support_tickets_status_enum, $10::uuid, $11, $12)`,
      [id, libraryId, branchId, superadminTicketId, ticketCode, category, subject, description, priority, actorUuid, createdByName, actor.actorRole ?? 'MANAGER'],
    );
    await recordSupportTicketCreatedAuditAndOutbox(manager, { actor, libraryId, branchId, ticketId: id, ticketCode, category, priority });
    return this.getTicketById(manager, libraryId, id, branchId);
  }

  assertTicketWritable(manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId?: string) {
    return assertTicketWritableHelper(manager, libraryId, ticketId, scopedBranchId);
  }

  async replyToTicket(manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId: string | undefined, message: string, actor: ManagerHelpSupportActorContext): Promise<ManagerSupportTicketDomain> {
    await addManagerTicketReplyHelper(manager, libraryId, ticketId, scopedBranchId, message, actor);
    return this.getTicketById(manager, libraryId, ticketId, scopedBranchId);
  }

  async updateTicketStatus(manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId: string | undefined, nextStatus: 'OPEN' | 'CLOSED', actor: ManagerHelpSupportActorContext): Promise<ManagerSupportTicketDomain> {
    await updateManagerTicketStatusHelper(manager, libraryId, ticketId, scopedBranchId, nextStatus, actor);
    return this.getTicketById(manager, libraryId, ticketId, scopedBranchId);
  }

  listAnnouncements(manager: EntityManager, libraryId: string, query: ManagerHelpSupportQueryDto, scopedBranchId?: string): Promise<{ items: ManagerSupportAnnouncementDomain[]; total: number; page: number; limit: number }> {
    return listManagerAnnouncementsHelper(manager, libraryId, query, scopedBranchId);
  }

  async attachFileToTicket(manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId: string | undefined, meta: ValidatedSupportAttachment): Promise<{ ticket: ManagerSupportTicketDomain; previousStorageKey: string | null }> {
    const previousStorageKey = await attachManagerTicketFileHelper(manager, libraryId, ticketId, scopedBranchId, meta);
    return { ticket: await this.getTicketById(manager, libraryId, ticketId, scopedBranchId), previousStorageKey };
  }

  getTicketAttachmentMeta(manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId?: string): Promise<ValidatedSupportAttachment> {
    return getManagerTicketAttachmentMetaHelper(manager, libraryId, ticketId, scopedBranchId);
  }
}
