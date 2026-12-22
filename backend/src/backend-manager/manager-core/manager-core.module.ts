// RESPONSIBILITY: Role-level framework infrastructure container for backend-manager (Rules 2, 0G, 103).
// FLOW: BackendManagerModule -> ManagerCoreModule -> exported guards/interceptors/services (business navigation moved to manager-navigation domain)

import { Global, Module, type DynamicModule, type Provider } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import {
  IdempotencyInterceptor,
  MANAGER_IDEMPOTENCY_REDIS_LEASE,
  type ManagerIdempotencyLeasePort,
} from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerDomainEventService } from '@/backend-manager/manager-core/manager-services/manager-domain-event.service.js';
import { ManagerI18nService } from '@/backend-manager/manager-core/manager-services/manager-i18n.service.js';
import {
  MANAGER_SYSTEM_STATUS_PROBE,
  type ManagerSystemStatusProbePort,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

const CORE_PROVIDERS: Provider[] = [
  JwtAuthGuard,
  RolesGuard,
  IdempotencyInterceptor,
  ManagerI18nService,
  ManagerDomainEventService,
];

@Global()
@Module({
  imports: [ConfigModule],
  providers: CORE_PROVIDERS,
  exports: CORE_PROVIDERS,
})
export class ManagerCoreModule {
  static register(
    redisLease?: ManagerIdempotencyLeasePort,
    systemStatusProbe?: ManagerSystemStatusProbePort,
  ): DynamicModule {
    const extra: Provider[] = [];
    if (redisLease) extra.push({ provide: MANAGER_IDEMPOTENCY_REDIS_LEASE, useValue: redisLease });
    if (systemStatusProbe) extra.push({ provide: MANAGER_SYSTEM_STATUS_PROBE, useValue: systemStatusProbe });
    return {
      module: ManagerCoreModule,
      global: true,
      imports: [ConfigModule],
      providers: [...CORE_PROVIDERS, ...extra],
      exports: [
        ...CORE_PROVIDERS,
        ...(redisLease ? [MANAGER_IDEMPOTENCY_REDIS_LEASE] : []),
        ...(systemStatusProbe ? [MANAGER_SYSTEM_STATUS_PROBE] : []),
      ],
    };
  }
}
