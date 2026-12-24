// RESPONSIBILITY: Idempotent forward-only MASTER_DB data backfill reconciling unlinked admin_support_tickets into superadmin_support_tickets_records.
// FLOW: run-master-migrations -> SuperadminSupportTicketsBackfillUnlinkedTenantTickets1796600000071 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSupportTicketsBackfillUnlinkedTenantTickets1796600000071 implements MigrationInterface {
  public readonly name = 'SuperadminSupportTicketsBackfillUnlinkedTenantTickets1796600000071';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $backfill$
      BEGIN
        IF to_regclass('public.admin_support_tickets') IS NULL
           OR to_regclass('public.superadmin_support_tickets_records') IS NULL THEN
          RETURN;
        END IF;

        INSERT INTO public.superadmin_support_tickets_records (
          id, library_id, tenant_name, category, priority, subject, description,
          contact, status, assigned_to, replies, has_attachment, attachments_list,
          sla_breach, created_at, updated_at, deleted_at
        )
        SELECT
          t.id::text,
          t.library_id::text,
          COALESCE(NULLIF(BTRIM(l.name), ''), 'Library Tenant'),
          COALESCE(NULLIF(BTRIM(t.category), ''), 'other'),
          CASE UPPER(COALESCE(t.priority::text, 'MEDIUM'))
            WHEN 'URGENT' THEN 'Critical'
            WHEN 'CRITICAL' THEN 'Critical'
            WHEN 'HIGH' THEN 'High'
            WHEN 'LOW' THEN 'Low'
            ELSE 'Medium'
          END,
          t.subject,
          t.description,
          COALESCE(t.ticket_code, ''),
          CASE UPPER(COALESCE(t.status::text, 'OPEN'))
            WHEN 'IN_PROGRESS' THEN 'In Progress'
            WHEN 'RESOLVED' THEN 'Resolved'
            WHEN 'CLOSED' THEN 'Closed'
            ELSE 'Open'
          END,
          '',
          COALESCE(t.replies_count, 0),
          (t.attachment_name IS NOT NULL),
          CASE
            WHEN t.attachment_name IS NOT NULL THEN jsonb_build_array(
              jsonb_build_object(
                'name', t.attachment_name,
                'mimeType', COALESCE(t.attachment_mime, ''),
                'sizeBytes', COALESCE(t.attachment_size_bytes, 0),
                'uploadedAt', COALESCE(t.updated_at, t.created_at)
              )
            )
            ELSE NULL
          END,
          false,
          t.created_at,
          t.updated_at,
          NULL
        FROM public.admin_support_tickets t
        LEFT JOIN public.libraries l ON l.id = t.library_id AND l.deleted_at IS NULL
        WHERE t.deleted_at IS NULL
          AND t.superadmin_ticket_id IS NULL
        ON CONFLICT (id) DO NOTHING;

        UPDATE public.admin_support_tickets t
        SET superadmin_ticket_id = t.id
        WHERE t.deleted_at IS NULL
          AND t.superadmin_ticket_id IS NULL
          AND EXISTS (
            SELECT 1
            FROM public.superadmin_support_tickets_records s
            WHERE s.id = t.id::text
          );
      END $backfill$;
    `);
  }

  public async down(): Promise<void> {
    // Forward-only data reconciliation: never delete mirrored customer support tickets on rollback.
  }
}
