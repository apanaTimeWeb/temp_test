// RESPONSIBILITY: Offline test stubs matching the 7 declared host core contracts for members-id-card-generator.
// FLOW: standalone tests -> core-contracts.stub.ts (never imported in production runtime)

export interface StubTenantContext {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId?: string;
  readonly roles?: string[];
}

export interface StubPaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export function stubBuildPaginationMeta(total: number, page: number, limit: number): StubPaginationMeta {
  const safeLimit = Math.max(1, limit);
  const safePage = Math.max(1, page);
  const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
  return {
    page: safePage,
    limit: safeLimit,
    total,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1 && totalPages > 0,
  };
}
