// RESPONSIBILITY: Ambient core host contract stubs for standalone dashboard-overview compilation (NOT imported in production).
// FLOW: standalone tsc check -> core-contracts.stub.ts -> type declarations only

export interface CoreContractTenantContextStub {
  readonly libraryId: string;
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles: readonly string[];
}

export interface CoreContractApiSuccessStub<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
  readonly statusCode?: number;
}

export const CORE_CONTRACT_STUB_MANIFEST = Object.freeze({
  submodule: 'dashboard-overview',
  budget: 7,
  readOnly: true,
});
