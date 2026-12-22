// RESPONSIBILITY: Ambient core host contract declarations for standalone communication-notification-center compilation (max 7 slots).
// FLOW: standalone tsc check -> contracts/core-contracts.stub.ts (excluded from production runtime bundle)

export interface CoreContractSlot {
  readonly id: string;
  readonly path: string;
  readonly kind: 'guard' | 'decorator' | 'interceptor' | 'type' | 'util' | 'dto';
}

export const COMMUNICATION_NOTIFICATION_CENTER_REQUIRED_CORE_CONTRACTS: ReadonlyArray<CoreContractSlot> = Object.freeze([
  { id: 'JwtAuthGuard', path: '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js', kind: 'guard' },
  { id: 'RolesGuard', path: '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js', kind: 'guard' },
  { id: 'AdminTenantScope', path: '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js', kind: 'decorator' },
  { id: 'IdempotencyInterceptor', path: '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js', kind: 'interceptor' },
  { id: 'ApiSuccess', path: '@/core/types/api-response.types.js', kind: 'type' },
  { id: 'buildPaginationMeta', path: '@/core/utils/pagination.utils.js', kind: 'util' },
  { id: 'extractReturningRows', path: '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js', kind: 'util' },
]);
