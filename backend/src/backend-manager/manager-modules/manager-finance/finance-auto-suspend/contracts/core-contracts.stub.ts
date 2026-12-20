// RESPONSIBILITY: Ambient core host contract stubs for standalone finance-auto-suspend compilation (NOT imported in production).
// FLOW: standalone tsc check -> core-contracts.stub.ts -> type declarations only

export interface CoreContractTenantContextStub {
  readonly libraryId: string;
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles: readonly string[];
}

export interface CoreContractPaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export const CORE_CONTRACT_STUB_MANIFEST = Object.freeze({
  submodule: 'finance-auto-suspend',
  budget: 7,
  emittedEvents: [
    'FINANCE.AUTO_SUSPEND.EXECUTED',
    'FINANCE.AUTO_SUSPEND.MEMBER_RESTORED',
  ],
});
