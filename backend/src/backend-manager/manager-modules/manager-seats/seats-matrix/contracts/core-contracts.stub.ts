// RESPONSIBILITY: Ambient core host contract stubs for standalone seats-matrix verification.
// FLOW: standalone tsc/test checks -> contracts/core-contracts.stub.ts

export interface SeatsMatrixHostContractManifest {
  readonly submodule: 'seats-matrix';
  readonly role: 'manager';
  readonly domain: 'manager-seats';
  readonly contracts: readonly string[];
}

export const SEATS_MATRIX_HOST_CONTRACTS: SeatsMatrixHostContractManifest = Object.freeze({
  submodule: 'seats-matrix',
  role: 'manager',
  domain: 'manager-seats',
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
