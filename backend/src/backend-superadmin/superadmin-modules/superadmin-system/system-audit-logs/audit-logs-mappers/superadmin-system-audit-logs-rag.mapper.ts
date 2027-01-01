// RESPONSIBILITY: Formats system audit logs responses into RAG-ready chunk payloads when ?format=rag is requested.
// FLOW: SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsRagMapper -> Controller response

import type { SystemAuditLogRecord } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-types/superadmin-system-audit-logs-types.js';

export interface SystemAuditLogRagChunk {
  readonly id: string;
  readonly source: 'superadmin-system-audit-logs';
  readonly text: string;
  readonly metadata: {
    readonly action: string;
    readonly occurredAt: string;
    readonly outcome?: string;
    readonly resourceType?: string | null;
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
      chunks: payload.items.map((item, index) => ({
        id: `system-audit-log-${index}`,
        source: 'superadmin-system-audit-logs',
        text: `Audit event ${item.action} at ${item.occurredAt}${item.outcome ? ` (${item.outcome})` : ''}.`,
        metadata: {
          action: item.action,
          occurredAt: item.occurredAt,
          ...(item.outcome !== undefined ? { outcome: item.outcome } : {}),
          ...(item.resourceType !== undefined ? { resourceType: item.resourceType } : {}),
        },
      })),
    };
  }
}
