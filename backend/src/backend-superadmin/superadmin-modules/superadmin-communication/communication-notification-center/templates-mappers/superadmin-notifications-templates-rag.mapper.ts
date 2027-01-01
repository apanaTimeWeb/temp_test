// RESPONSIBILITY: Formats notifications-templates domain records into compact RAG markdown documents.
// FLOW: controllers -> SuperadminNotificationsTemplatesRagMapper -> mapped output

import type { NotificationTemplateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-services/superadmin-notifications-templates.service.js';

export class SuperadminNotificationsTemplatesRagMapper {
  static toRagDocument(records: readonly NotificationTemplateRecord[]): {
    format: 'rag';
    module: string;
    total: number;
    document: string;
  } {
    const lines = records.map(
      (r, i) => `${i + 1}. [template-${i + 1}] ${r.name} (priority=${r.defaultPriority}) - ${r.description}`,
    );
    return {
      format: 'rag',
      module: 'superadmin-notifications-templates',
      total: records.length,
      document: lines.join('\n'),
    };
  }
}
