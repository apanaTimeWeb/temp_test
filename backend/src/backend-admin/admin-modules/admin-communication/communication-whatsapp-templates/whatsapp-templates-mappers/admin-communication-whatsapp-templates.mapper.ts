// RESPONSIBILITY: Pure mapper transforming admin_whatsapp_templates rows to domain model and escaping LIKE wildcards.
// FLOW: repositories -> admin-communication-whatsapp-templates.mapper.ts -> domain model

import type {
  AdminCommunicationWhatsappTemplateDomain,
  AdminWhatsappDispatchModeType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import type { AdminWhatsappTemplateSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-types/admin-communication-whatsapp-templates.types.js';

export type { AdminWhatsappTemplateSqlRow };

export function escapeWhatsappTemplateLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

export function mapAdminWhatsappTemplateRow(row: AdminWhatsappTemplateSqlRow): AdminCommunicationWhatsappTemplateDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    templateKey: row.template_key,
    title: row.title,
    category: row.category,
    icon: row.icon,
    body: row.body,
    triggerEvent: row.trigger_event,
    dispatchMode: row.dispatch_mode as AdminWhatsappDispatchModeType,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
