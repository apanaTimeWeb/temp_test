// RESPONSIBILITY: Ambient core host contract stubs for standalone finance-fines-payments verification (Rule 0A.2, Gate 10).
// FLOW: standalone tests / tooling -> core-contracts.stub.ts

export interface FinesPaymentsContractStub {
  readonly id: string;
  readonly path: string;
}

export const FINANCE_FINES_PAYMENTS_CORE_CONTRACTS: readonly FinesPaymentsContractStub[] = Object.freeze([
  { id: 'JwtAuthGuard', path: '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js' },
  { id: 'RolesGuard', path: '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js' },
  { id: 'Roles', path: '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js' },
  { id: 'ManagerTenantId', path: '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js' },
  { id: 'IdempotencyInterceptor', path: '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js' },
  { id: 'PaginationQueryDto', path: '@/core/dto/pagination-query.dto.js' },
  { id: 'buildPaginationMeta', path: '@/core/utils/pagination.utils.js' },
]);
