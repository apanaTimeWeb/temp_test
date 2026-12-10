// RESPONSIBILITY: Pure mapper transforming admin_whatsapp_templates rows to domain model.
// FLOW: AdminCommunicationWhatsappTemplatesRepository -> admin-communication-whatsapp-templates.mapper.ts -> mapped output

import type {
  AdminCommunicationWhatsappTemplateDomain,
  AdminWhatsappDispatchModeType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

export interface AdminWhatsappTemplateSqlRow {
  id: string;
  library_id: string;
  template_key: string;
  title: string;
  category: string | null;
  icon: string | null;
  body: string;
  trigger_event: string | null;
  dispatch_mode: string;
  created_at: Date | string;
  updated_at: Date | string;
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
