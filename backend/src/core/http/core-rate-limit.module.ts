// RESPONSIBILITY: Global NestJS core module exporting CorePlatformRateLimitService & CoreRateLimitTierGuard for all portals.
// FLOW: AppModule.register -> CoreRateLimitModule.register -> CoreRateLimitTierGuard

import { Global, Module, type DynamicModule } from '@nestjs/common';

import { CoreRateLimitTierGuard } from '@/core/http/guards/core-rate-limit-tier.guard.js';
import { CorePlatformRateLimitService } from '@/core/http/services/core-platform-rate-limit.service.js';

@Global()
@Module({})
export class CoreRateLimitModule {
  static register(rateLimitService: CorePlatformRateLimitService): DynamicModule {
    return {
      module: CoreRateLimitModule,
      global: true,
      providers: [
        { provide: CorePlatformRateLimitService, useValue: rateLimitService },
        CoreRateLimitTierGuard,
      ],
      exports: [CorePlatformRateLimitService, CoreRateLimitTierGuard],
    };
  }
}
