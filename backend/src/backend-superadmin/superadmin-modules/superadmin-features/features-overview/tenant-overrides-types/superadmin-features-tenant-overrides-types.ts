// RESPONSIBILITY: Type definitions for features-tenant-overrides.
// FLOW: SuperadminFeaturesTenantOverridesCommandController | SuperadminFeaturesTenantOverridesQueryController | SuperadminFeaturesTenantOverridesQueryService | SuperadminFeaturesTenantOverridesSearchRepository -> superadmin-features-tenant-overrides-types.ts

export type TenantOverrideStatus = 'Force_Enabled' | 'Force_Disabled';
export type TenantOverridePortalScope = 'ADMIN' | 'MANAGER' | 'BOTH';

export interface TenantModuleOverrideRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly branchId?: string;
  readonly branchName?: string;
  readonly portalScope?: TenantOverridePortalScope;
  readonly moduleId: string;
  readonly moduleName: string;
  readonly overrideStatus: TenantOverrideStatus;
  readonly reason: string;
  readonly updatedAt: string;
  readonly updatedBy: string;
  readonly expiresAt?: string;
}

export interface TenantOverridesActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}
