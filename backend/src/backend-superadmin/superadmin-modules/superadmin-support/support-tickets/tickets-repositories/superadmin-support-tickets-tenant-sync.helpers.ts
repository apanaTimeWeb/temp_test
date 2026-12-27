// RESPONSIBILITY: Atomic two-way ticket sync SQL helpers mirroring Superadmin create/transition updates into public.admin_support_tickets.
// FLOW: SuperadminSupportTicketsSearchRepository -> superadmin-support-tickets-tenant-sync.helpers.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { UUID_REGEX } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.helpers.js';
import {
  buildTenantSyncedMessages,
  countSupportReplies,
  mapSaPriorityToAdminEnum,
  mapSaStatusToAdminEnum,
  normalizeSupportCategory,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-sync.helpers.js';
import type { SupportTicketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

interface SqlRunner {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

/** Mirrors a Superadmin-created ticket into admin_support_tickets using explicit branchId or unambiguous single active branch. */
export async function mirrorCreatedTicketToTenantTx(tx: SqlRunner, record: SupportTicketRecord): Promise<void> {
  if (!UUID_REGEX.test(record.id) || !UUID_REGEX.test(record.libraryId)) return;
  let branchId: string | null = null;
  if (record.branchId && UUID_REGEX.test(record.branchId)) {
    const verified = (await tx.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [record.libraryId, record.branchId],
    )) as Array<{ id?: string }>;
    branchId = verified[0]?.id ?? null;
  }
  if (!branchId) {
    const branches = (await tx.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 2`,
      [record.libraryId],
    )) as Array<{ id?: string }>;
    // Do not silently mirror onto an arbitrary first branch when a tenant has 0 or multiple active branches.
    if (branches.length !== 1 || !branches[0]?.id) return;
    branchId = branches[0].id;
  }

  const publicMessages = buildTenantSyncedMessages(record.messages);
  const ticketCode = `SUP-${record.id.slice(0, 6).toUpperCase()}`;
  await tx.query(
    `INSERT INTO public.admin_support_tickets (
       id, library_id, branch_id, superadmin_ticket_id, ticket_code, category,
       subject, description, priority, status, replies_count, messages, resolution_notes,
       created_by_name, created_by_role
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6,
       $7, $8, $9::text::public.admin_support_tickets_priority_enum,
       $10::text::public.admin_support_tickets_status_enum,
       $11::int, $12::jsonb, $13, 'Platform Support', 'SUPERADMIN'
     ) ON CONFLICT (id) DO NOTHING`,
    [
      randomUUID(), record.libraryId, branchId, record.id, ticketCode,
      normalizeSupportCategory(record.category), record.subject, record.desc ?? record.subject,
      mapSaPriorityToAdminEnum(record.priority), mapSaStatusToAdminEnum(record.status),
      countSupportReplies(publicMessages), JSON.stringify(publicMessages), record.resolutionNotes ?? null,
    ],
  );
}

/** Syncs Superadmin ticket status, priority, public replies (never internal notes), and resolution notes back to Admin/Manager. */
export async function syncTransitionToTenantTx(tx: SqlRunner, record: SupportTicketRecord): Promise<void> {
  if (!UUID_REGEX.test(record.id) || !UUID_REGEX.test(record.libraryId)) return;
  const publicMessages = buildTenantSyncedMessages(record.messages);
  const resolutionNotes =
    record.resolutionNotes ?? (typeof record.resolution?.notes === 'string' ? record.resolution.notes : null);
  const params: unknown[] = [
    record.id, mapSaStatusToAdminEnum(record.status), mapSaPriorityToAdminEnum(record.priority),
    JSON.stringify(publicMessages), countSupportReplies(publicMessages), resolutionNotes,
    record.libraryId,
  ];
  await tx.query(
    `UPDATE public.admin_support_tickets
        SET status = $2::text::public.admin_support_tickets_status_enum,
            priority = $3::text::public.admin_support_tickets_priority_enum,
            messages = $4::jsonb,
            replies_count = $5::int,
            resolution_notes = COALESCE($6, resolution_notes),
            revision = revision + 1,
            updated_at = NOW()
      WHERE superadmin_ticket_id = $1::uuid AND library_id = $7::uuid
        AND deleted_at IS NULL`,
    params,
  );
}
