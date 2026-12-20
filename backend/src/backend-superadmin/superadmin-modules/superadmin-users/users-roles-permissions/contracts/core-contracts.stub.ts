// RESPONSIBILITY: Ambient portability contract stub documenting host dependencies consumed by users-roles-permissions & co-located users-security-accounts (Gate 10).
// FLOW: Standalone typecheck / portability checks -> contracts/core-contracts.stub.ts

export interface CoreContractsStub {
  readonly SuperadminJwtAuthGuard: true;
  readonly SuperadminRolesGuard: true;
  readonly SuperadminIdempotencyInterceptor: true;
  readonly SuperadminCurrentUserDecorator: true;
  readonly SuperadminValidationPipe: true;
  readonly SuperadminResponseInterceptor: true;
}

export const USERS_ROLES_PERMISSIONS_REQUIRED_HOST_CONTRACTS: CoreContractsStub = Object.freeze({
  SuperadminJwtAuthGuard: true,
  SuperadminRolesGuard: true,
  SuperadminIdempotencyInterceptor: true,
  SuperadminCurrentUserDecorator: true,
  SuperadminValidationPipe: true,
  SuperadminResponseInterceptor: true,
});
