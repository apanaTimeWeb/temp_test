// RESPONSIBILITY: Global core module for backend-superadmin guards, roles, and idempotency (Rule 2, 0G, 83, 103).
// FLOW: SuperadminCoreModule -> Global Superadmin Guards & Interceptors
import { Global, Module } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

@Global()
@Module({
  providers: [SuperadminJwtAuthGuard, SuperadminRolesGuard, SuperadminIdempotencyInterceptor],
  exports: [SuperadminJwtAuthGuard, SuperadminRolesGuard, SuperadminIdempotencyInterceptor],
})
export class SuperadminCoreModule {}
