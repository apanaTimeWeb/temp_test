// RESPONSIBILITY: Idempotent MASTER_DB migration adding Admin/Manager reply sync columns, normalizing priority/category values, reconciling legacy ticket links, and backfilling any unlinked rows.
// FLOW: run-master-migrations -> SuperadminSupportTicketsTwoWaySyncAndNormalize1796600000079 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSupportTicketsTwoWaySyncAndNormalize1796600000079 implements MigrationInterface {
  public readonly name = 'SuperadminSupportTicketsTwoWaySyncAndNormalize1796600000079';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $sync$
      BEGIN
        IF to_regclass('public.admin_support_tickets') IS NOT NULL THEN
          ALTER TABLE public.admin_support_tickets
            ADD COLUMN IF NOT EXISTS messages jsonb NOT NULL DEFAULT '[]'::jsonb;
          ALTER TABLE public.admin_support_tickets
            ADD COLUMN IF NOT EXISTS resolution_notes text;
        END IF;

        IF to_regclass('public.superadmin_support_tickets_records') IS NULL THEN
          RETURN;
        END IF;

        -- Normalize legacy 'Critical' / uppercase priorities into canonical Superadmin priority values.
        UPDATE public.superadmin_support_tickets_records
           SET priority = CASE UPPER(BTRIM(COALESCE(priority, 'Medium')))
             WHEN 'CRITICAL' THEN 'Urgent'
             WHEN 'URGENT' THEN 'Urgent'
             WHEN 'HIGH' THEN 'High'
             WHEN 'LOW' THEN 'Low'
             ELSE 'Medium'
           END,
               updated_at = NOW()
         WHERE priority IS DISTINCT FROM CASE UPPER(BTRIM(COALESCE(priority, 'Medium')))
             WHEN 'CRITICAL' THEN 'Urgent'
             WHEN 'URGENT' THEN 'Urgent'
             WHEN 'HIGH' THEN 'High'
             WHEN 'LOW' THEN 'Low'
             ELSE 'Medium'
           END;

        -- Normalize raw lowercase/uppercase categories from Admin & Manager into canonical Superadmin categories.
        UPDATE public.superadmin_support_tickets_records
           SET category = CASE LOWER(BTRIM(COALESCE(category, 'Other')))
             WHEN 'technical' THEN 'Technical issue'
             WHEN 'technical issue' THEN 'Technical issue'
             WHEN 'tech' THEN 'Technical issue'
             WHEN 'billing' THEN 'Billing issue'
             WHEN 'billing issue' THEN 'Billing issue'
             WHEN 'finance' THEN 'Billing issue'
             WHEN 'branch creation request' THEN 'Branch creation request'
             WHEN 'plan upgrade request' THEN 'Plan upgrade request'
             WHEN 'account' THEN 'Account access issue'
             WHEN 'account access' THEN 'Account access issue'
             WHEN 'account access issue' THEN 'Account access issue'
             WHEN 'data correction request' THEN 'Data correction request'
             WHEN 'feature' THEN 'Feature request'
             WHEN 'feature request' THEN 'Feature request'
             WHEN 'bug' THEN 'Bug report'
             WHEN 'bug report' THEN 'Bug report'
             WHEN 'security' THEN 'Security complaint'
             WHEN 'security complaint' THEN 'Security complaint'
             WHEN 'other' THEN 'Other'
             WHEN 'general' THEN 'Other'
             WHEN 'support' THEN 'Other'
             ELSE COALESCE(NULLIF(BTRIM(category), ''), 'Other')
           END,
               updated_at = NOW()
         WHERE LOWER(BTRIM(COALESCE(category, ''))) IN (
           'technical', 'tech', 'billing', 'finance', 'account', 'account access',
           'feature', 'bug', 'security', 'other', 'general', 'support', ''
         )
         AND category IS DISTINCT FROM CASE LOWER(BTRIM(COALESCE(category, 'Other')))
             WHEN 'technical' THEN 'Technical issue'
             WHEN 'technical issue' THEN 'Technical issue'
             WHEN 'tech' THEN 'Technical issue'
             WHEN 'billing' THEN 'Billing issue'
             WHEN 'billing issue' THEN 'Billing issue'
             WHEN 'finance' THEN 'Billing issue'
             WHEN 'branch creation request' THEN 'Branch creation request'
             WHEN 'plan upgrade request' THEN 'Plan upgrade request'
             WHEN 'account' THEN 'Account access issue'
             WHEN 'account access' THEN 'Account access issue'
             WHEN 'account access issue' THEN 'Account access issue'
             WHEN 'data correction request' THEN 'Data correction request'
             WHEN 'feature' THEN 'Feature request'
             WHEN 'feature request' THEN 'Feature request'
             WHEN 'bug' THEN 'Bug report'
             WHEN 'bug report' THEN 'Bug report'
             WHEN 'security' THEN 'Security complaint'
             WHEN 'security complaint' THEN 'Security complaint'
             WHEN 'other' THEN 'Other'
             WHEN 'general' THEN 'Other'
             WHEN 'support' THEN 'Other'
             ELSE COALESCE(NULLIF(BTRIM(category), ''), 'Other')
           END;

        -- Reconcile legacy non-UUID library_id slugs against active libraries matched by exact case-insensitive name.
        IF to_regclass('public.libraries') IS NOT NULL THEN
          UPDATE public.superadmin_support_tickets_records s
             SET library_id = l.id::text,
                 updated_at = NOW()
            FROM public.libraries l
           WHERE s.deleted_at IS NULL
             AND l.deleted_at IS NULL
             AND s.library_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
             AND LOWER(BTRIM(s.tenant_name)) = LOWER(BTRIM(l.name));
        END IF;

        IF to_regclass('public.admin_support_tickets') IS NULL THEN
          RETURN;
        END IF;

        -- VPS idempotent backfill guard: mirror any still-unlinked Admin/Manager ticket with canonical priority/category.
        INSERT INTO public.superadmin_support_tickets_records (
          id, library_id, tenant_name, category, priority, subject, description,
          contact, status, assigned_to, replies, has_attachment, attachments_list,
          sla_breach, created_at, updated_at, deleted_at
        )
        SELECT
          t.id::text,
          t.library_id::text,
          COALESCE(NULLIF(BTRIM(l.name), ''), 'Library Tenant'),
          CASE LOWER(BTRIM(COALESCE(t.category, 'Other')))
            WHEN 'technical' THEN 'Technical issue'
            WHEN 'tech' THEN 'Technical issue'
            WHEN 'billing' THEN 'Billing issue'
            WHEN 'finance' THEN 'Billing issue'
            WHEN 'bug' THEN 'Bug report'
            WHEN 'feature' THEN 'Feature request'
            WHEN 'security' THEN 'Security complaint'
            WHEN 'account' THEN 'Account access issue'
            WHEN 'other' THEN 'Other'
            WHEN 'general' THEN 'Other'
            ELSE COALESCE(NULLIF(BTRIM(t.category), ''), 'Other')
          END,
          CASE UPPER(COALESCE(t.priority::text, 'MEDIUM'))
            WHEN 'URGENT' THEN 'Urgent'
            WHEN 'CRITICAL' THEN 'Urgent'
            WHEN 'HIGH' THEN 'High'
            WHEN 'LOW' THEN 'Low'
            ELSE 'Medium'
          END,
          t.subject,
          t.description,
          COALESCE(t.ticket_code, ''),
          CASE UPPER(COALESCE(t.status::text, 'OPEN'))
            WHEN 'IN_PROGRESS' THEN 'In-Progress'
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

        -- Sync any existing Superadmin replies/resolution notes/statuses back to linked Admin/Manager rows (public messages only).
        UPDATE public.admin_support_tickets t
           SET status = (CASE s.status
                 WHEN 'Resolved' THEN 'RESOLVED'
                 WHEN 'Closed' THEN 'CLOSED'
                 WHEN 'In-Progress' THEN 'IN_PROGRESS'
                 WHEN 'Escalated' THEN 'IN_PROGRESS'
                 ELSE 'OPEN'
               END)::text::public.admin_support_tickets_status_enum,
               resolution_notes = COALESCE(s.resolution_notes, s.resolution->>'notes', t.resolution_notes),
               messages = COALESCE(
                 (
                   SELECT jsonb_agg(
                     jsonb_build_object(
                       'id', COALESCE(elem->>'id', ''),
                       'sender', COALESCE(elem->>'sender', 'Support Team'),
                       'role', COALESCE(NULLIF(elem->>'role', ''), NULLIF(elem->>'senderRole', ''), 'support_agent'),
                       'timestamp', COALESCE(elem->>'timestamp', s.updated_at::text),
                       'text', COALESCE(elem->>'text', '')
                     )
                   )
                   FROM jsonb_array_elements(COALESCE(s.messages, '[]'::jsonb)) elem
                   WHERE COALESCE(LOWER(elem->>'isInternalNote'), 'false') <> 'true'
                     AND LOWER(COALESCE(elem->>'role', elem->>'senderRole', '')) IN ('tenant_admin', 'support_agent', 'system')
                 ),
                 '[]'::jsonb
               ),
               replies_count = COALESCE(
                 (
                   SELECT COUNT(*)::int
                   FROM jsonb_array_elements(COALESCE(s.messages, '[]'::jsonb)) elem
                   WHERE COALESCE(LOWER(elem->>'isInternalNote'), 'false') <> 'true'
                     AND LOWER(COALESCE(elem->>'role', elem->>'senderRole', '')) IN ('support_agent', 'system')
                 ),
                 0
               ),
               updated_at = NOW()
          FROM public.superadmin_support_tickets_records s
         WHERE t.deleted_at IS NULL
           AND s.deleted_at IS NULL
           AND t.superadmin_ticket_id IS NOT NULL
           AND s.id = t.superadmin_ticket_id::text
           AND (
             s.messages IS NOT NULL
             OR s.resolution_notes IS NOT NULL
             OR s.status IN ('In-Progress', 'Escalated', 'Resolved', 'Closed')
           );
      END $sync$;
    `);
  }

  public async down(): Promise<void> {
    // Forward-only migration: never drop customer ticket messages/resolution history or delete mirrored rows.
  }
}
