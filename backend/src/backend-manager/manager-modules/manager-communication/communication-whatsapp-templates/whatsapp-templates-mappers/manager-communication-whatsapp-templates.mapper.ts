// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-whatsapp-templates (Rule 89).
// FLOW: repositories -> ManagerCommunicationWhatsappTemplatesMapper -> domain model

import type { ManagerWhatsappTemplateDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type { ManagerWhatsappTemplateRow } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

export class ManagerCommunicationWhatsappTemplatesMapper {
  static toDomain(row: ManagerWhatsappTemplateRow): ManagerWhatsappTemplateDomain {
    return {
      id: row.id,
      templateKey: row.templateKey,
      title: row.title,
      category: row.category ?? 'General',
      icon: row.icon ?? null,
      body: row.body,
      triggerEvent: row.triggerEvent ?? null,
      dispatchMode: row.dispatchMode,
      revision: Number(row.revision ?? 0),
    };
  }

  static toEntity(domain: Partial<ManagerWhatsappTemplateDomain>): Record<string, unknown> {
    return {
      id: domain.id,
      template_key: domain.templateKey,
      title: domain.title,
      category: domain.category ?? null,
      icon: domain.icon ?? null,
      body: domain.body,
      trigger_event: domain.triggerEvent ?? null,
      dispatch_mode: domain.dispatchMode,
      revision: domain.revision ?? 0,
    };
  }
}
