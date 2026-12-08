// RESPONSIBILITY: Role-level framework infrastructure container for backend-manager (Rule 2, Rule 0G, Rule 103).
// FLOW: ManagerCoreModule -> Global Manager Guards, Decorators & Interceptors
import { Global, Module } from '@nestjs/common';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';

@Global()
@Module({
  providers: [JwtAuthGuard, RolesGuard, IdempotencyInterceptor],
  exports: [JwtAuthGuard, RolesGuard, IdempotencyInterceptor],
})
export class ManagerCoreModule {}
