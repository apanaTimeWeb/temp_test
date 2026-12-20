// RESPONSIBILITY: Ambient host core contract stubs matching src/core/* public signatures 1:1 for offline compilation (Rule 0A.2, Rule 90 Gate 7).
// FLOW: standalone tsc --noEmit -> contracts/core-contracts.stub.ts

export interface PaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface ApiSuccessStub<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly meta?: PaginationMetaStub;
  readonly requestId: string;
  readonly statusCode?: number;
}

export interface ValidationErrorItemStub {
  readonly field: string;
  readonly message: string;
}

export interface ApiFailureStub {
  readonly success: false;
  readonly message: string;
  readonly data: null;
  readonly error: string;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
  readonly validationErrors?: readonly ValidationErrorItemStub[];
}

export interface AdminTenantContextStub {
  readonly libraryId: string;
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles: readonly string[];
}

export type AdminSettlementOutboxEventContract = {
  readonly eventId: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly schemaVersion: 1;
};

export interface BaseBranchScopedEntityStub {
  id: string;
  libraryId: string;
  branchId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export function buildPaginationMetaStub(total: number, page: number, limit: number): PaginationMetaStub {
  const safeLimit = Math.max(1, limit);
  const totalPages = Math.ceil(total / safeLimit);
  return {
    total,
    page,
    limit: safeLimit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
