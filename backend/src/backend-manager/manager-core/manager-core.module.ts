// RESPONSIBILITY: Role-level framework infrastructure container for backend-manager (Rule 2, Rule 0G, Rule 103).
// FLOW: manager domain aggregator module -> ManagerCoreModule -> controllers/providers

import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerI18nService } from '@/backend-manager/manager-core/manager-services/manager-i18n.service.js';
import { ManagerDomainEventService } from '@/backend-manager/manager-core/manager-services/manager-domain-event.service.js';
import { ManagerNavigationController } from '@/backend-manager/manager-core/manager-controllers/manager-navigation.controller.js';

@Global()
@Module({
  imports: [ConfigModule],
  controllers: [ManagerNavigationController],
  providers: [JwtAuthGuard, RolesGuard, IdempotencyInterceptor, ManagerI18nService, ManagerDomainEventService],
  exports: [JwtAuthGuard, RolesGuard, IdempotencyInterceptor, ManagerI18nService, ManagerDomainEventService],
})
export class ManagerCoreModule {}
