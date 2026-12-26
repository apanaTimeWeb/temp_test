// RESPONSIBILITY: Idempotent backfill migration seeding 7 starter WhatsApp templates for existing libraries (S24 #1a).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> public.admin_whatsapp_templates

import { STARTER_WHATSAPP_TEMPLATES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-seeds/admin-communication-whatsapp-templates-starter.seed.js';
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationWhatsappTemplatesSeedStarter1796600000152 implements MigrationInterface {
  name = 'AdminCommunicationWhatsappTemplatesSeedStarter1796600000152';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const tpl of STARTER_WHATSAPP_TEMPLATES) {
      await queryRunner.query(
        `INSERT INTO public.admin_whatsapp_templates
           (library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode)
         SELECT l.id,
                $1::varchar(64),
                $2::varchar(120),
                $3::varchar(64),
                $4::varchar(16),
                $5::text,
                $6::varchar(120),
                $7::public.admin_whatsapp_templates_dispatch_mode_enum
           FROM public.libraries l
          WHERE l.deleted_at IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_whatsapp_templates t
               WHERE t.library_id = l.id AND LOWER(t.template_key) = LOWER($1::text)
            )
         ON CONFLICT (library_id, LOWER(template_key)) WHERE deleted_at IS NULL DO NOTHING`,
        [tpl.templateKey, tpl.title, tpl.category, tpl.icon, tpl.body, tpl.triggerEvent, tpl.dispatchMode],
      );
    }
  }

  public async down(): Promise<void> {
    // Non-destructive seed migration: intentionally leaves tenant-editable templates intact.
  }
}
