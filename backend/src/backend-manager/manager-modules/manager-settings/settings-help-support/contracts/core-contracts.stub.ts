// RESPONSIBILITY: Ambient core host contract stubs for standalone settings-help-support verification.
// FLOW: standalone tsc/test checks -> contracts/core-contracts.stub.ts

export interface SettingsHelpSupportHostContractManifest {
  readonly submodule: 'settings-help-support';
  readonly role: 'manager';
  readonly domain: 'manager-settings';
  readonly contracts: readonly string[];
}

export const SETTINGS_HELP_SUPPORT_HOST_CONTRACTS: SettingsHelpSupportHostContractManifest = Object.freeze({
  submodule: 'settings-help-support',
  role: 'manager',
  domain: 'manager-settings',
  contracts: [
    'JwtAuthGuard',
    'RolesGuard',
    'ManagerTenantId',
    'IdempotencyInterceptor',
    'PaginationQueryDto',
    'buildPaginationMeta',
    'TypeORM DataSource',
  ],
});
