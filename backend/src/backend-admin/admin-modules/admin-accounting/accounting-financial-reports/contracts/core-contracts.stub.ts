// RESPONSIBILITY: Ambient host core contract stubs matching src/core/* signatures 1:1 for offline compilation (Rule 0A.2, Rule 90 Gate 7).
// FLOW: standalone tsc --noEmit -> contracts/core-contracts.stub.ts

export interface ApiSuccessStub<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
  readonly statusCode?: number;
}

export interface ApiFailureStub {
  readonly success: false;
  readonly message: string;
  readonly data: null;
  readonly error: string;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
}

export interface AdminTenantContextStub {
  readonly libraryId: string;
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles: readonly string[];
}
