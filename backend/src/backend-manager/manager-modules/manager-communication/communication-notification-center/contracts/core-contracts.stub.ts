// RESPONSIBILITY: Ambient core host contract stubs for standalone communication-notification-center compilation (NOT imported in production).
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

export interface CoreContractApiSuccessStub<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly meta?: CoreContractPaginationMetaStub;
  readonly requestId: string;
  readonly statusCode?: number;
}

export interface CoreContractGuardStub {
  canActivate(context: unknown): boolean | Promise<boolean>;
}

export interface CoreContractInterceptorStub {
  intercept(context: unknown, next: unknown): unknown;
}

export const CORE_CONTRACT_STUB_MANIFEST = Object.freeze({
  submodule: 'communication-notification-center',
  budget: 7,
  emittedEvents: [
    'COMMUNICATION.NOTIFICATION.CREATED',
    'COMMUNICATION.NOTIFICATION.READ',
    'COMMUNICATION.NOTIFICATION.ALL_READ',
    'COMMUNICATION.NOTIFICATION.DISMISSED',
  ],
});
