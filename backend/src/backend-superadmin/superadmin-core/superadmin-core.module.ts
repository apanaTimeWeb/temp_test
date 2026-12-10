// RESPONSIBILITY: Global core module for backend-superadmin guards, roles, validation, response, and idempotency (Rule 2, 0G, 83, 103).
// FLOW: superadmin domain aggregator module -> SuperadminCoreModule -> controllers/providers

import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminPlatformScopeGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-platform-scope.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    SuperadminJwtAuthGuard,
    SuperadminRolesGuard,
    SuperadminPlatformScopeGuard,
    SuperadminIdempotencyInterceptor,
    SuperadminResponseInterceptor,
    SuperadminValidationPipe,
  ],
  exports: [
    SuperadminJwtAuthGuard,
    SuperadminRolesGuard,
    SuperadminPlatformScopeGuard,
    SuperadminIdempotencyInterceptor,
    SuperadminResponseInterceptor,
    SuperadminValidationPipe,
  ],
})
export class SuperadminCoreModule {}
