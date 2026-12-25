// RESPONSIBILITY: Atomic ticket status transition helper (OPEN <-> CLOSED) for admin_support_tickets with HQ inbox mirror.
// FLOW: AdminSettingsSupportService -> updateSupportTicketStatusRow -> PostgreSQL

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import {
  AdminSettingsSupportNotFoundException,
  AdminSettingsSupportTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';
import type {
  AdminSettingsSupportMapper,
  AdminSupportTicketDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import type { AdminSettingsSupportAuditInput, AdminSettingsSupportOutboxInput } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-types/admin-settings-support.types.js';
import type { EntityManager } from 'typeorm';

export async function executeTicketStatusUpdate(
  manager: EntityManager,
  writeRepository: { writeAuditLog: (m: EntityManager, i: AdminSettingsSupportAuditInput) => Promise<void>; writeOutboxEvent: (m: EntityManager, i: AdminSettingsSupportOutboxInput) => Promise<void> },
  mapper: AdminSettingsSupportMapper,
  p: { libraryId: string; ticketId: string; branchId?: string; status: 'OPEN' | 'CLOSED'; actorId: string; actorRole: string; eventType: string; requestId: string },
): Promise<AdminSettingsSupportTicketDomain> {
  const { previousStatus, ticket } = await updateSupportTicketStatusRow(manager, mapper, p.libraryId, p.ticketId, p.branchId, p.status);
  await writeRepository.writeAuditLog(manager, {
    libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType,
    resourceId: ticket.id, requestId: p.requestId, reason: `Ticket ${ticket.ticketCode} status ${previousStatus} -> ${p.status}`,
    newValue: { ticketCode: ticket.ticketCode, previousStatus, status: p.status },
  });
  await writeRepository.writeOutboxEvent(manager, {
    eventType: p.eventType, aggregateId: ticket.id,
    payload: { libraryId: p.libraryId, ticketId: ticket.id, ticketCode: ticket.ticketCode, status: p.status, actorId: p.actorId, requestId: p.requestId },
  });
  return ticket;
}

/** [Scope: TENANT_DB] Closes or reopens an admin support ticket and mirrors status to HQ inbox atomically. */
export async function updateSupportTicketStatusRow(
  manager: EntityManager,
  mapper: AdminSettingsSupportMapper,
  libraryId: string,
  ticketId: string,
  branchId: string | undefined,
  nextStatus: 'OPEN' | 'CLOSED',
): Promise<{ previousStatus: string; ticket: AdminSettingsSupportTicketDomain }> {
  const existingRows = (await manager.query(
    `SELECT id::text AS id, superadmin_ticket_id::text AS superadmin_ticket_id, status::text AS status
       FROM public.admin_support_tickets
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
      LIMIT 1 FOR UPDATE`,
    [libraryId, ticketId, branchId ?? null],
  )) as Array<{ id: string; superadmin_ticket_id: string | null; status: string }>;
  const existing = existingRows[0];
  if (!existing) throw new AdminSettingsSupportNotFoundException();

  const updatedRows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_support_tickets
          SET status = $3::text::public.admin_support_tickets_status_enum,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                  ticket_code, category, subject, description, priority::text AS priority, status::text AS status,
                  replies_count, superadmin_ticket_id::text AS superadmin_ticket_id, messages, resolution_notes,
                  attachment_name, attachment_mime, attachment_size_bytes,
                  created_by_user_id::text AS created_by_user_id, created_by_name, created_by_role, created_at`,
      [libraryId, ticketId, nextStatus],
    ),
  ) as AdminSupportTicketDbRow[];
  if (!updatedRows[0]) throw new AdminSettingsSupportTransactionFailedException();

  if (existing.superadmin_ticket_id) {
    const hqStatus = nextStatus === 'CLOSED' ? 'Closed' : 'Open';
    await manager.query(
      `UPDATE public.superadmin_support_tickets_records
          SET status = $2, updated_at = NOW()
        WHERE id = $1 AND library_id = $3 AND deleted_at IS NULL`,
      [existing.superadmin_ticket_id, hqStatus, libraryId],
    );
  }
  return { previousStatus: existing.status, ticket: mapper.toDomain(updatedRows[0]) };
}
