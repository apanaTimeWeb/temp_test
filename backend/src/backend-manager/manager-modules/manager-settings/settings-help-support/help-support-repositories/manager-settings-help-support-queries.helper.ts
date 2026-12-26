// RESPONSIBILITY: Extracted attachment and announcement SQL query helpers keeping ManagerSettingsHelpSupportRepository <= 200L.
// FLOW: ManagerSettingsHelpSupportRepository -> manager-settings-help-support-queries.helper.ts -> PostgreSQL

import {
  ManagerSettingsHelpSupportForbiddenException,
  ManagerSettingsHelpSupportNotFoundException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';
import {
  resolveSupportBusinessDate,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-audit.helper.js';
import { assertSupportBranchBelongsToLibrary } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSupportAnnouncementDomain } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type { ManagerHelpSupportQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import type { ValidatedSupportAttachment } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-attachment.helper.js';

export async function listManagerAnnouncementsHelper(
  manager: EntityManager, libraryId: string, query: ManagerHelpSupportQueryDto, scopedBranchId?: string,
): Promise<{ items: ManagerSupportAnnouncementDomain[]; total: number; page: number; limit: number }> {
  if (scopedBranchId) await assertSupportBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
  const businessDate = await resolveSupportBusinessDate(manager, libraryId);
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
  const params: unknown[] = [libraryId, businessDate];
  const branchFilter = scopedBranchId ? ` AND (branch_id = $3::uuid OR branch_id IS NULL)` : '';
  if (scopedBranchId) params.push(scopedBranchId);
  const where = `library_id = $1::uuid AND deleted_at IS NULL AND valid_till >= $2::date AND COALESCE(status, 'PUBLISHED') = 'PUBLISHED' AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb AND (superadmin_notice_id IS NULL OR COALESCE(channels, '["IN_APP"]'::jsonb) @> '["IN_APP"]'::jsonb)${branchFilter}`;
  const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_notices WHERE ${where}`, params)) as Array<{ total: number }>;
  const rows = (await manager.query(
    `SELECT id, title, message, priority, created_at::text AS "createdAt"
       FROM public.admin_notices WHERE ${where}
      ORDER BY created_at DESC, id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit],
  )) as ManagerSupportAnnouncementDomain[];
  return { items: rows, total: Number(countRows[0]?.total ?? 0), page, limit };
}

export async function attachManagerTicketFileHelper(
  manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId: string | undefined, meta: ValidatedSupportAttachment,
): Promise<string | null> {
  const existingRows = (await manager.query(
    `SELECT id, branch_id AS "branchId", superadmin_ticket_id::text AS "superadminTicketId",
            attachment_storage_key AS "previousStorageKey"
       FROM public.admin_support_tickets
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
    [libraryId, ticketId],
  )) as Array<{ id: string; branchId: string; superadminTicketId: string | null; previousStorageKey: string | null }>;
  const existing = existingRows[0];
  if (!existing) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
  if (scopedBranchId && existing.branchId !== scopedBranchId) {
    throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch support ticket access denied');
  }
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
          SET has_attachment = true, attachments_list = $2::jsonb, updated_at = NOW()
        WHERE id = $1 AND deleted_at IS NULL`,
      [existing.superadminTicketId, entry],
    );
  }
  return existing.previousStorageKey;
}

export async function getManagerTicketAttachmentMetaHelper(
  manager: EntityManager, libraryId: string, ticketId: string, scopedBranchId?: string,
): Promise<ValidatedSupportAttachment> {
  const rows = (await manager.query(
    `SELECT branch_id AS "branchId", attachment_storage_key AS "storageKey",
            attachment_name AS "displayName", attachment_mime AS "mimeType", attachment_size_bytes AS "sizeBytes"
       FROM public.admin_support_tickets
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, ticketId],
  )) as Array<{ branchId: string; storageKey: string | null; displayName: string | null; mimeType: string | null; sizeBytes: number | null }>;
  const row = rows[0];
  if (!row) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket not found');
  if (scopedBranchId && row.branchId !== scopedBranchId) {
    throw new ManagerSettingsHelpSupportForbiddenException('Cross-branch support ticket access denied');
  }
  if (!row.storageKey || !row.mimeType) throw new ManagerSettingsHelpSupportNotFoundException('Support ticket has no attachment');
  return { storageKey: row.storageKey, displayName: row.displayName ?? 'attachment', mimeType: row.mimeType, sizeBytes: Number(row.sizeBytes ?? 0) };
}
