// RESPONSIBILITY: Role-level framework infrastructure container for backend-admin (Rule 2, Rule 0G, Rule 103).
// FLOW: AdminCoreModule -> Global Admin Guards, Decorators & Interceptors
import { Global, Module } from '@nestjs/common';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

@Global()
@Module({
  providers: [JwtAuthGuard, RolesGuard, IdempotencyInterceptor],
  exports: [JwtAuthGuard, RolesGuard, IdempotencyInterceptor],
})
export class AdminCoreModule {}
