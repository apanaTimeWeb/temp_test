// RESPONSIBILITY: RAG projection mapper for superadmin-notifications-overview-dispatch.
// FLOW: SuperadminNotificationsOverviewDispatchQueryController -> SuperadminNotificationsOverviewDispatchRagMapper -> RAG document

import type { NotificationDispatchRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';

export interface NotificationsOverviewDispatchRagDocument {
  readonly format: 'rag';
  readonly module: 'notifications-overview-dispatch';
  readonly generatedAt: string;
  readonly totalRecords: number;
  readonly documents: readonly {
    readonly id: string;
    readonly text: string;
    readonly metadata: {
      readonly category: string;
      readonly targetScope: string;
      readonly priority: string;
      readonly status: string;
      readonly createdAt: string;
    };
  }[];
}

export class SuperadminNotificationsOverviewDispatchRagMapper {
  static toRagDocument(records: readonly NotificationDispatchRecord[]): NotificationsOverviewDispatchRagDocument {
    return {
      format: 'rag',
      module: 'notifications-overview-dispatch',
      generatedAt: new Date().toISOString(),
      totalRecords: records.length,
      documents: records.map((record, index) => ({
        id: `dispatch-${index}`,
        text: `Dispatch #${index + 1} (${record.category}, ${record.priority}) "${record.title}" targeting ${record.targetScope} via [${record.channels.join(', ')}] is ${record.status}.`,
        metadata: {
          category: record.category,
          targetScope: record.targetScope,
          priority: record.priority,
          status: record.status,
          createdAt: record.createdAt,
        },
      })),
    };
  }
}
