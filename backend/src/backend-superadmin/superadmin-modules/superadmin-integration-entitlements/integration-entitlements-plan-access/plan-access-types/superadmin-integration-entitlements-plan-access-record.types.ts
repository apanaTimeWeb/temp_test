// RESPONSIBILITY: Shared domain record type for integration-entitlements-plan-access.
export interface PlanProviderEntitlementRecord {
  readonly planCode: string;
  readonly providerKey: string;
  readonly allowed: boolean;
  readonly updatedAt: string;
}
