// RESPONSIBILITY: Role-level framework infrastructure container for backend-admin (Rule 2, Rule 0G, Rule 103).
// FLOW: BackendAdminModule -> AdminCoreModule -> controllers/providers

import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AdminCoreJwtAuthGuard, JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { AdminCoreRolesGuard, RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminCoreIdempotencyInterceptor, IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { AdminI18nService } from '@/backend-admin/admin-core/admin-services/admin-i18n.service.js';
import { AdminDomainEventService } from '@/backend-admin/admin-core/admin-services/admin-domain-event.service.js';
import { AdminNavigationShellService } from '@/backend-admin/admin-core/admin-services/admin-navigation-shell.service.js';
import { AdminNavigationShellController } from '@/backend-admin/admin-core/admin-controllers/admin-navigation-shell.controller.js';

@Global()
@Module({
  imports: [ConfigModule],
  controllers: [AdminNavigationShellController],
  providers: [
    AdminCoreJwtAuthGuard,
    AdminCoreRolesGuard,
    AdminCoreIdempotencyInterceptor,
    JwtAuthGuard,
    RolesGuard,
    IdempotencyInterceptor,
    AdminI18nService,
    AdminDomainEventService,
    AdminNavigationShellService,
  ],
  exports: [
    AdminCoreJwtAuthGuard,
    AdminCoreRolesGuard,
    AdminCoreIdempotencyInterceptor,
    JwtAuthGuard,
    RolesGuard,
    IdempotencyInterceptor,
    AdminI18nService,
    AdminDomainEventService,
    AdminNavigationShellService,
  ],
})
export class AdminCoreModule {}
