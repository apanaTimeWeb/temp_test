// RESPONSIBILITY: Ambient core host contract stubs for standalone settings-security verification.
// FLOW: standalone tsc/test checks -> contracts/core-contracts.stub.ts

export interface SettingsSecurityHostContractManifest {
  readonly submodule: 'settings-security';
  readonly role: 'manager';
  readonly domain: 'manager-settings';
  readonly contracts: readonly string[];
}

export const SETTINGS_SECURITY_HOST_CONTRACTS: SettingsSecurityHostContractManifest = Object.freeze({
  submodule: 'settings-security',
  role: 'manager',
  domain: 'manager-settings',
  contracts: [
    'JwtAuthGuard',
    'RolesGuard',
    'ManagerTenantId',
    'IdempotencyInterceptor',
    'CoreAuthorizationContextService',
    'PaginationQueryDto',
    'TypeORM DataSource',
  ],
});
