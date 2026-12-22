// RESPONSIBILITY: Ambient portability contract stub documenting host dependencies consumed by usage-quota-requests (Gate 10).
// FLOW: Standalone typecheck / portability checks -> contracts/core-contracts.stub.ts

export interface CoreContractsStub {
  readonly SuperadminJwtAuthGuard: true;
  readonly SuperadminRolesGuard: true;
  readonly SuperadminIdempotencyInterceptor: true;
  readonly SuperadminCurrentUserDecorator: true;
  readonly SuperadminValidationPipe: true;
  readonly SuperadminResponseInterceptor: true;
}

export const USAGE_QUOTA_REQUESTS_REQUIRED_HOST_CONTRACTS: CoreContractsStub = Object.freeze({
  SuperadminJwtAuthGuard: true,
  SuperadminRolesGuard: true,
  SuperadminIdempotencyInterceptor: true,
  SuperadminCurrentUserDecorator: true,
  SuperadminValidationPipe: true,
  SuperadminResponseInterceptor: true,
});
