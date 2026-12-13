// RESPONSIBILITY: RAG projection mapper for superadmin-integrations-providers.
// FLOW: SuperadminIntegrationsProvidersQueryController -> SuperadminIntegrationsProvidersRagMapper -> RAG document

import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-types/superadmin-integrations-providers-record.types.js';

export interface IntegrationsProvidersRagDocument {
  readonly format: 'rag';
  readonly module: 'integrations-providers';
  readonly generatedAt: string;
  readonly totalRecords: number;
  readonly documents: readonly {
    readonly id: string;
    readonly text: string;
    readonly metadata: {
      readonly providerKey: string;
      readonly enabled: boolean;
      readonly environment: string;
      readonly updatedAt: string;
    };
  }[];
}

export class SuperadminIntegrationsProvidersRagMapper {
  static toRagDocument(records: readonly IntegrationProviderRecord[]): IntegrationsProvidersRagDocument {
    return {
      format: 'rag',
      module: 'integrations-providers',
      generatedAt: new Date().toISOString(),
      totalRecords: records.length,
      documents: records.map((record) => ({
        id: record.providerKey,
        text: `Integration provider ${record.providerKey} (${record.environment}) is ${record.enabled ? 'ENABLED' : 'DISABLED'}.`,
        metadata: {
          providerKey: record.providerKey,
          enabled: record.enabled,
          environment: record.environment,
          updatedAt: record.updatedAt,
        },
      })),
    };
  }
}
