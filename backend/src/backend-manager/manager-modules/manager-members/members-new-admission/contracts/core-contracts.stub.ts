// RESPONSIBILITY: Offline test stubs matching the 6 declared host core contracts for members-new-admission.
// FLOW: standalone tests -> core-contracts.stub.ts (never imported in production runtime)

export interface StubTenantContext {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId?: string;
  readonly roles?: string[];
}

export interface StubPaginationQuery {
  readonly page?: number;
  readonly limit?: number;
}
