// RESPONSIBILITY: RAG projection mapper for superadmin-integrations-logs.
// FLOW: SuperadminIntegrationsLogsController -> SuperadminIntegrationsLogsRagMapper -> RAG document

import type { IntegrationDiagnosticLog } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-repositories/superadmin-integrations-logs-store.repository.js';

export interface IntegrationsLogsRagDocument {
  readonly format: 'rag';
  readonly module: 'integrations-logs';
  readonly generatedAt: string;
  readonly totalRecords: number;
  readonly documents: readonly {
    readonly id: string;
    readonly text: string;
    readonly metadata: {
      readonly providerKey: string;
      readonly statusCode: number;
      readonly latencyMs: number;
      readonly occurredAt: string;
    };
  }[];
}

export class SuperadminIntegrationsLogsRagMapper {
  static toRagDocument(records: readonly IntegrationDiagnosticLog[]): IntegrationsLogsRagDocument {
    return {
      format: 'rag',
      module: 'integrations-logs',
      generatedAt: new Date().toISOString(),
      totalRecords: records.length,
      documents: records.map((record, index) => ({
        id: `integration-log-${index}`,
        text: `Integration log #${index + 1} for ${record.providerKey} returned HTTP ${record.statusCode} in ${record.latencyMs}ms at ${record.occurredAt}.`,
        metadata: {
          providerKey: record.providerKey,
          statusCode: record.statusCode,
          latencyMs: record.latencyMs,
          occurredAt: record.occurredAt,
        },
      })),
    };
  }
}
