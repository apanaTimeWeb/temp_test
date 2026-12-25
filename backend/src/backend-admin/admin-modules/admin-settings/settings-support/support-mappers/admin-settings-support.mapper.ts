// RESPONSIBILITY: Pure mapper and PG error helper for admin_support_tickets and announcements (Rule 89).
// FLOW: repositories | service -> AdminSettingsSupportMapper -> domain objects

import { Injectable } from '@nestjs/common';

import {
  filterAdminPublicMessages,
  mapAdminPriorityToSuperadmin,
  normalizeAdminCategoryForSuperadmin,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support-sync.helper.js';

import type {
  AdminSettingsSupportAnnouncementDomain,
  AdminSettingsSupportTicketDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import type { AdminSupportAnnouncementDbRow } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-types/admin-settings-support.types.js';

export { mapAdminPriorityToSuperadmin, normalizeAdminCategoryForSuperadmin };

export interface AdminSupportTicketDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly ticket_code: string;
  readonly category: string;
  readonly subject: string;
  readonly description: string;
  readonly priority: string;
  readonly status: string;
  readonly replies_count: number;
  readonly superadmin_ticket_id: string | null;
  readonly messages?: unknown;
  readonly resolution_notes?: string | null;
  readonly attachment_name?: string | null;
  readonly attachment_mime?: string | null;
  readonly attachment_size_bytes?: number | null;
  readonly created_by_user_id?: string | null;
  readonly created_by_name?: string | null;
  readonly created_by_role?: string | null;
  readonly created_at: Date | string;
}

/** Extracts a PostgreSQL error code from direct or TypeORM driverError shapes. */
export function extractSupportPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

@Injectable()
export class AdminSettingsSupportMapper {
  /** Maps a DB support ticket row into a pure domain object. */
  toDomain(row: AdminSupportTicketDbRow): AdminSettingsSupportTicketDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      ticketCode: row.ticket_code,
      category: row.category,
      subject: row.subject,
      description: row.description,
      priority: row.priority,
      status: row.status,
      repliesCount: Number(row.replies_count ?? 0),
      superadminTicketId: row.superadmin_ticket_id,
      messages: filterAdminPublicMessages(row.messages),
      resolutionNotes: row.resolution_notes ?? null,
      attachmentName: row.attachment_name ?? null,
      attachmentMime: row.attachment_mime ?? null,
      attachmentSizeBytes: row.attachment_size_bytes ?? null,
      createdByUserId: row.created_by_user_id ?? null,
      createdByName: row.created_by_name ?? null,
      createdByRole: row.created_by_role ?? null,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }

  /** Maps a platform announcement DB row into a pure domain object. */
  toAnnouncementDomain(row: AdminSupportAnnouncementDbRow): AdminSettingsSupportAnnouncementDomain {
    const publishedRaw = row.created_at ?? row.updated_at;
    return {
      id: row.id,
      title: typeof row.title === 'string' && row.title.trim() ? row.title.trim() : 'Platform Notice',
      message: typeof row.message === 'string' ? row.message : '',
      priority: typeof row.priority === 'string' && row.priority.trim() ? row.priority : 'STANDARD',
      category: typeof row.category === 'string' && row.category.trim() ? row.category : 'Operational Bulletin',
      publishedAt: publishedRaw instanceof Date ? publishedRaw.toISOString() : String(publishedRaw ?? ''),
      validTill: typeof row.valid_till === 'string' && row.valid_till.trim() ? row.valid_till.slice(0, 10) : null,
    };
  }
}
