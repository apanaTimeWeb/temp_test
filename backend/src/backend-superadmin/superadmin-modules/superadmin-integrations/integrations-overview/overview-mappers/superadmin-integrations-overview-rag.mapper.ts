// RESPONSIBILITY: RAG projection mapper for superadmin-integrations-overview.
// FLOW: SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewRagMapper -> RAG document

import type { IntegrationsOverviewSummary } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.js';

export interface IntegrationsOverviewRagDocument {
  readonly format: 'rag';
  readonly module: 'integrations-overview';
  readonly generatedAt: string;
  readonly summary: IntegrationsOverviewSummary;
  readonly document: string;
}

export class SuperadminIntegrationsOverviewRagMapper {
  static toRagDocument(summary: IntegrationsOverviewSummary): IntegrationsOverviewRagDocument {
    return {
      format: 'rag',
      module: 'integrations-overview',
      generatedAt: summary.generatedAt,
      summary,
      document: [
        '# Superadmin Integrations Overview',
        `- Total Providers: ${summary.totalProviders}`,
        `- Healthy Providers: ${summary.healthyProviders}`,
        `- Degraded Providers: ${summary.degradedProviders}`,
        `- Deliveries (24h): ${summary.totalWebhookDeliveries24h}`,
      ].join('\n'),
    };
  }
}
