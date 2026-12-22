// RESPONSIBILITY: Ambient core host contract stubs for standalone settings-branch-info verification.
// FLOW: standalone tsc/test checks -> contracts/core-contracts.stub.ts

export interface SettingsBranchInfoHostContractManifest {
  readonly submodule: 'settings-branch-info';
  readonly role: 'manager';
  readonly domain: 'manager-settings';
  readonly contracts: readonly string[];
}

export const SETTINGS_BRANCH_INFO_HOST_CONTRACTS: SettingsBranchInfoHostContractManifest = Object.freeze({
  submodule: 'settings-branch-info',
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
