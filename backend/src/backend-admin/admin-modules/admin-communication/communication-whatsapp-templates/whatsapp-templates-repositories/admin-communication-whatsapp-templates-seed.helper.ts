// RESPONSIBILITY: Idempotently seeds the 7 starter WhatsApp templates when a brand-new library has zero rows (including soft-deleted) (S24 #1a).
// FLOW: AdminCommunicationWhatsappTemplatesService.listTemplates -> seedStarterWhatsappTemplatesIfEmpty

import { STARTER_WHATSAPP_TEMPLATES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-seeds/admin-communication-whatsapp-templates-starter.seed.js';
import type { EntityManager } from 'typeorm';

export async function seedStarterWhatsappTemplatesIfEmpty(
  manager: EntityManager,
  libraryId: string,
): Promise<boolean> {
  const existing = (await manager.query(
    `SELECT 1 FROM public.admin_whatsapp_templates WHERE library_id = $1::uuid LIMIT 1`,
    [libraryId],
  )) as Array<unknown>;
  if (Array.isArray(existing) && existing.length > 0) return false;

  for (const tpl of STARTER_WHATSAPP_TEMPLATES) {
    await manager.query(
      `INSERT INTO public.admin_whatsapp_templates
         (library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode)
       VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8::public.admin_whatsapp_templates_dispatch_mode_enum)
       ON CONFLICT (library_id, LOWER(template_key)) WHERE deleted_at IS NULL DO NOTHING`,
      [libraryId, tpl.templateKey, tpl.title, tpl.category, tpl.icon, tpl.body, tpl.triggerEvent, tpl.dispatchMode],
    );
  }
  return true;
}
