// RESPONSIBILITY: Superadmin read-only attachment resolver streaming tenant-uploaded support files from CoreLocalFileStorage.
// FLOW: SuperadminSupportTicketsService -> superadmin-support-tickets-attachment.helper.ts -> CoreLocalFileStorage

import path from 'node:path';

import { SuperadminSupportTicketsNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import { UUID_REGEX } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.helpers.js';
import {
  readScopedFile,
  resolveLibraryStorageDir,
  resolveUploadRoot,
} from '@/core/storage/core-local-file-storage.service.js';

const LEGACY_SUPPORT_UPLOAD_ROOT = path.resolve(resolveUploadRoot(), 'support-attachments');

export interface SupportTicketAttachmentPayload {
  readonly buffer: Buffer;
  readonly displayName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

function safeDownloadName(raw: string | null): string {
  const base = path.basename(String(raw || 'attachment'))
    .replaceAll(/[\u0000-\u001f\u007f"\\/:*?<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'attachment').slice(0, 120);
}

export async function readSupportTicketAttachmentFromDb(
  ds: { query(sql: string, params?: unknown[]): Promise<unknown> },
  ticketId: string,
): Promise<SupportTicketAttachmentPayload> {
  const cleanId = ticketId.trim();
  if (!UUID_REGEX.test(cleanId)) {
    throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.ATTACHMENT_NOT_FOUND', 'No downloadable attachment found for this ticket.');
  }
  const rows = (await ds.query(
    `SELECT library_id::text AS library_id, attachment_storage_key, attachment_name, attachment_mime, attachment_size_bytes
       FROM public.admin_support_tickets
      WHERE superadmin_ticket_id = $1::uuid AND deleted_at IS NULL
      ORDER BY updated_at DESC LIMIT 1`,
    [cleanId],
  )) as Array<{
    library_id: string;
    attachment_storage_key: string | null;
    attachment_name: string | null;
    attachment_mime: string | null;
    attachment_size_bytes: number | null;
  }>;
  const row = rows[0];
  if (!row?.attachment_storage_key || !row.attachment_mime) {
    throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.ATTACHMENT_NOT_FOUND', 'No downloadable attachment found for this ticket.');
  }
  const buffer = await readScopedFile(resolveLibraryStorageDir(row.library_id, 'support'), row.attachment_storage_key, {
    allowPdf: true,
    legacyFallbackDir: LEGACY_SUPPORT_UPLOAD_ROOT,
  });
  return {
    buffer,
    displayName: safeDownloadName(row.attachment_name),
    mimeType: row.attachment_mime,
    sizeBytes: Number(row.attachment_size_bytes ?? buffer.length),
  };
}
