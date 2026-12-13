// RESPONSIBILITY: RAG projection mapper for superadmin-integration-entitlements-plan-access.
// FLOW: SuperadminIntegrationEntitlementsPlanAccessQueryController -> SuperadminIntegrationEntitlementsPlanAccessRagMapper -> RAG document

import type { PlanProviderEntitlementRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-types/superadmin-integration-entitlements-plan-access-record.types.js';

export interface IntegrationEntitlementsPlanAccessRagDocument {
  readonly format: 'rag';
  readonly module: 'integration-entitlements-plan-access';
  readonly generatedAt: string;
  readonly totalRecords: number;
  readonly documents: readonly {
    readonly id: string;
    readonly text: string;
    readonly metadata: {
      readonly planCode: string;
      readonly providerKey: string;
      readonly allowed: boolean;
      readonly updatedAt: string;
    };
  }[];
}

export class SuperadminIntegrationEntitlementsPlanAccessRagMapper {
  static toRagDocument(
    records: readonly PlanProviderEntitlementRecord[],
  ): IntegrationEntitlementsPlanAccessRagDocument {
    return {
      format: 'rag',
      module: 'integration-entitlements-plan-access',
      generatedAt: new Date().toISOString(),
      totalRecords: records.length,
      documents: records.map((record) => ({
        id: `${record.planCode}:${record.providerKey}`,
        text: `Plan ${record.planCode} integration entitlement for ${record.providerKey} is ${record.allowed ? 'ALLOWED' : 'DENIED'}.`,
        metadata: {
          planCode: record.planCode,
          providerKey: record.providerKey,
          allowed: record.allowed,
          updatedAt: record.updatedAt,
        },
      })),
    };
  }
}
