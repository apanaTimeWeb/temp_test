// RESPONSIBILITY: Extracted attachment, reply, status, and announcement SQL query helpers for help & support.
// FLOW: ManagerSettingsHelpSupportRepository -> manager-settings-help-support-queries.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_HELP_SUPPORT_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import {
  ManagerSettingsHelpSupportForbiddenException,
  ManagerSettingsHelpSupportNotFoundException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';
import {
  recordSupportTicketAuditAndOutbox,
  resolveSupportBusinessDate,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-audit.helper.js';
import {
  assertSupportBranchBelongsToLibrary,
  toSupportUuidOrNull,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSupportAnnouncementDomain } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type { ManagerHelpSupportQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import type { ValidatedSupportAttachment } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-attachment.helper.js';
import type { ManagerHelpSupportActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-types/manager-settings-help-support.types.js';

function assertTicketBranchAccess(row: { branchId: string; createdByRole?: string | null }, scopedBranchId?: string): void {
  if (scopedBranchId && row.branchId !== scopedBranchId && row.createdByRole !== 'SUPERADMIN') {
    throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch support ticket access denied');
  }
}

export async function listManagerAnnouncementsHelper(
  manager: EntityManager, libraryId: string, query: ManagerHelpSupportQueryDto, scopedBranchId?: string,
): Promise<{ items: ManagerSupportAnnouncementDomain[]; total: number; page: number; limit: number }> {
  if (scopedBranchId) await assertSupportBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
  const businessDate = await resolveSupportBusinessDate(manager, libraryId);
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
  // Read platform broadcasts from MASTER_DB superadmin_communication_notices_records targeted to MANAGER role
  // (matching Admin's AdminSettingsSupportReadRepository.listAnnouncements), not local branch admin_notices.
  const where = `deleted_at IS NULL
    AND UPPER(COALESCE(status, 'ACTIVE')) NOT IN ('ARCHIVED', 'DELETED', 'DRAFT', 'EXPIRED')
    AND COALESCE(delivery_channels, '["IN_APP"]'::jsonb) @> '["IN_APP"]'::jsonb
    AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
    AND (
      NULLIF(BTRIM(COALESCE(valid_till::text, '')), '') IS NULL
      OR (
        valid_till::text ~ '^\\d{4}-\\d{2}-\\d{2}'
        AND SUBSTRING(valid_till::text FROM 1 FOR 10)::date >= $2::date
      )
    )
    AND (
      COALESCE(audience_scope, 'ALL_LIBRARIES') = 'ALL_LIBRARIES'
      OR COALESCE(target_library_ids, '[]'::jsonb) @> jsonb_build_array($1::text)
    )`;
  const params: unknown[] = [libraryId, businessDate];
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.superadmin_communication_notices_records WHERE ${where}`,
    params,
  )) as Array<{ total: number }>;
  const rows = (await manager.query(
    `SELECT id::text AS id, title, message, COALESCE(NULLIF(BTRIM(priority), ''), 'STANDARD') AS priority,
            COALESCE(created_at, updated_at)::text AS "createdAt"
       FROM public.superadmin_communication_notices_records
      WHERE ${where}
      ORDER BY COALESCE(updated_at, created_at) DESC, id DESC
      LIMIT $3 OFFSET $4`,
    [...params, limit, (page - 1) * limit],
  )) as ManagerSupportAnnouncementDomain[];
  return { items: rows, total: Number(countRows[0]?.total ?? 0), page, limit };
}

export async function assertTicketWritableHelper(
  manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId?: string,
): Promise<{ id: string; branchId: string; createdByRole: string | null }> {
  const rows = (await manager.query(
    `SELECT id, branch_id AS "branchId", created_by_role AS "createdByRole"
       FROM public.admin_support_tickets WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, ticketId],
  )) as Array<{ id: string; branchId: string; createdByRole: string | null }>;
  if (!rows[0]) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
  assertTicketBranchAccess(rows[0], scopedBranchId);
  return rows[0];
}

export async function attachManagerTicketFileHelper(
  manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId: string | undefined, meta: ValidatedSupportAttachment,
): Promise<string | null> {
  const existingRows = (await manager.query(
    `SELECT id, branch_id AS "branchId", created_by_role AS "createdByRole", superadmin_ticket_id::text AS "superadminTicketId", attachment_storage_key AS "previousStorageKey"
       FROM public.admin_support_tickets WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
    [libraryId, ticketId],
  )) as Array<{ id: string; branchId: string; createdByRole: string | null; superadminTicketId: string | null; previousStorageKey: string | null }>;
  const existing = existingRows[0];
  if (!existing) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
  assertTicketBranchAccess(existing, scopedBranchId);
  await manager.query(
    `UPDATE public.admin_support_tickets
        SET attachment_storage_key = $3, attachment_name = $4, attachment_mime = $5,
            attachment_size_bytes = $6, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, ticketId, meta.storageKey, meta.displayName, meta.mimeType, meta.sizeBytes],
  );
  if (existing.superadminTicketId) {
    const entry = JSON.stringify([{ name: meta.displayName, mimeType: meta.mimeType, sizeBytes: meta.sizeBytes, uploadedAt: new Date().toISOString() }]);
    await manager.query(
      `UPDATE public.superadmin_support_tickets_records
          SET has_attachment = true,
              attachments_list = CASE WHEN jsonb_typeof(attachments_list) = 'array' THEN attachments_list || $2::jsonb ELSE $2::jsonb END,
              updated_at = NOW()
        WHERE id = $1 AND library_id = $3 AND deleted_at IS NULL`,
      [existing.superadminTicketId, entry, libraryId],
    );
  }
  return existing.previousStorageKey;
}

export async function addManagerTicketReplyHelper(
  manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId: string | undefined, message: string, actor: ManagerHelpSupportActorContext,
): Promise<string> {
  const existingRows = (await manager.query(
    `SELECT id, branch_id AS "branchId", ticket_code AS "ticketCode", created_by_role AS "createdByRole", superadmin_ticket_id::text AS "superadminTicketId"
       FROM public.admin_support_tickets WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
    [libraryId, ticketId],
  )) as Array<{ id: string; branchId: string; ticketCode: string | null; createdByRole: string | null; superadminTicketId: string | null }>;
  const existing = existingRows[0];
  if (!existing) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
  assertTicketBranchAccess(existing, scopedBranchId);

  const actorUuid = toSupportUuidOrNull(actor.actorId);
  const senderRows = actorUuid
    ? ((await manager.query(`SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Branch Manager') AS display_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorUuid])) as Array<{ display_name?: string }>)
    : [];
  const sender = String(senderRows[0]?.display_name ?? '').trim() || 'Branch Manager';
  const entry = JSON.stringify([{ id: randomUUID(), role: 'manager', sender, text: message, timestamp: new Date().toISOString() }]);

  await manager.query(
    `UPDATE public.admin_support_tickets
        SET messages = CASE WHEN jsonb_typeof(messages) = 'array' THEN messages || $3::jsonb ELSE $3::jsonb END,
            replies_count = COALESCE(replies_count, 0) + 1, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, ticketId, entry],
  );
  if (existing.superadminTicketId) {
    await manager.query(
      `UPDATE public.superadmin_support_tickets_records
          SET replies = COALESCE(replies, 0) + 1,
              messages = CASE WHEN jsonb_typeof(messages) = 'array' THEN messages || $2::jsonb ELSE $2::jsonb END,
              updated_at = NOW()
        WHERE id = $1 AND library_id = $3 AND deleted_at IS NULL`,
      [existing.superadminTicketId, entry, libraryId],
    );
  }
  const ticketCode = existing.ticketCode ?? ticketId;
  await recordSupportTicketAuditAndOutbox(manager, {
    actor, libraryId, branchId: existing.branchId, ticketId, ticketCode,
    operation: 'SUPPORT_TICKET_REPLIED', eventType: MANAGER_HELP_SUPPORT_EVENTS.TICKET_REPLIED,
    detail: `Manager replied on ticket ${ticketCode}`, newValue: { ticketCode },
  });
  return existing.branchId;
}

export async function updateManagerTicketStatusHelper(
  manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId: string | undefined, nextStatus: 'OPEN' | 'CLOSED', actor: ManagerHelpSupportActorContext,
): Promise<string> {
  const existingRows = (await manager.query(
    `SELECT id, branch_id AS "branchId", ticket_code AS "ticketCode", status::text AS status, created_by_role AS "createdByRole", superadmin_ticket_id::text AS "superadminTicketId"
       FROM public.admin_support_tickets WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
    [libraryId, ticketId],
  )) as Array<{ id: string; branchId: string; ticketCode: string | null; status: string; createdByRole: string | null; superadminTicketId: string | null }>;
  const existing = existingRows[0];
  if (!existing) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
  assertTicketBranchAccess(existing, scopedBranchId);

  await manager.query(
    `UPDATE public.admin_support_tickets
        SET status = $3::text::public.admin_support_tickets_status_enum, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, ticketId, nextStatus],
  );
  if (existing.superadminTicketId) {
    await manager.query(
      `UPDATE public.superadmin_support_tickets_records SET status = $2, updated_at = NOW() WHERE id = $1 AND library_id = $3 AND deleted_at IS NULL`,
      [existing.superadminTicketId, nextStatus === 'CLOSED' ? 'Closed' : 'Open', libraryId],
    );
  }
  const ticketCode = existing.ticketCode ?? ticketId;
  const eventType = nextStatus === 'CLOSED' ? MANAGER_HELP_SUPPORT_EVENTS.TICKET_CLOSED : MANAGER_HELP_SUPPORT_EVENTS.TICKET_REOPENED;
  await recordSupportTicketAuditAndOutbox(manager, {
    actor, libraryId, branchId: existing.branchId, ticketId, ticketCode,
    operation: nextStatus === 'CLOSED' ? 'SUPPORT_TICKET_CLOSED' : 'SUPPORT_TICKET_REOPENED',
    eventType, detail: `Ticket ${ticketCode} status ${existing.status} -> ${nextStatus}`,
    newValue: { ticketCode, previousStatus: existing.status, status: nextStatus },
  });
  return existing.branchId;
}

export async function getManagerTicketAttachmentMetaHelper(
  manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId?: string,
): Promise<ValidatedSupportAttachment> {
  const rows = (await manager.query(
    `SELECT branch_id AS "branchId", created_by_role AS "createdByRole", attachment_storage_key AS "storageKey",
            attachment_name AS "displayName", attachment_mime AS "mimeType", attachment_size_bytes AS "sizeBytes"
       FROM public.admin_support_tickets WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, ticketId],
  )) as Array<{ branchId: string; createdByRole: string | null; storageKey: string | null; displayName: string | null; mimeType: string | null; sizeBytes: number | null }>;
  const row = rows[0];
  if (!row) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
  assertTicketBranchAccess(row, scopedBranchId);
  if (!row.storageKey || !row.mimeType) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket has no attachment');
  return { storageKey: row.storageKey, displayName: row.displayName ?? 'attachment', mimeType: row.mimeType, sizeBytes: Number(row.sizeBytes ?? 0) };
}
