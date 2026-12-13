// RESPONSIBILITY: Shared domain record type for integration-entitlements-plan-access.
// FLOW: SuperadminIntegrationEntitlementsPlanAccessReadRepository | SuperadminIntegrationEntitlementsPlanAccessService -> superadmin-integration-entitlements-plan-access-record.types.ts

export interface PlanProviderEntitlementRecord {
  readonly planCode: string;
  readonly providerKey: string;
  readonly allowed: boolean;
  readonly updatedAt: string;
}
