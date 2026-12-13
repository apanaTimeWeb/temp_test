// RESPONSIBILITY: Formats system audit logs responses into RAG-ready chunk payloads when ?format=rag is requested.
// FLOW: SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsRagMapper -> Controller response

import type { SystemAuditLogRecord } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-repositories/superadmin-system-audit-logs-store.repository.js';

export interface SystemAuditLogRagChunk {
  readonly id: string;
  readonly source: 'superadmin-system-audit-logs';
  readonly text: string;
  readonly metadata: {
    readonly actorId: string;
    readonly action: string;
    readonly occurredAt: string;
    readonly outcome?: string;
    readonly resourceType?: string | null;
    readonly resourceId?: string | null;
    readonly libraryId?: string | null;
  };
}

export interface SystemAuditLogsRagResponse {
  readonly format: 'rag';
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly chunks: readonly SystemAuditLogRagChunk[];
}

export class SuperadminSystemAuditLogsRagMapper {
  static toRagResponse(payload: {
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly items: readonly SystemAuditLogRecord[];
  }): SystemAuditLogsRagResponse {
    return {
      format: 'rag',
      total: payload.total,
      page: payload.page,
      limit: payload.limit,
      chunks: payload.items.map((item) => ({
        id: `system-audit-log:${item.id}`,
        source: 'superadmin-system-audit-logs',
        text: `Audit event ${item.action} by actor ${item.actorId} at ${item.occurredAt}${item.outcome ? ` (${item.outcome})` : ''}.`,
        metadata: {
          actorId: item.actorId,
          action: item.action,
          occurredAt: item.occurredAt,
          ...(item.outcome !== undefined ? { outcome: item.outcome } : {}),
          ...(item.resourceType !== undefined ? { resourceType: item.resourceType } : {}),
          ...(item.resourceId !== undefined ? { resourceId: item.resourceId } : {}),
          ...(item.libraryId !== undefined ? { libraryId: item.libraryId } : {}),
        },
      })),
    };
  }
}
