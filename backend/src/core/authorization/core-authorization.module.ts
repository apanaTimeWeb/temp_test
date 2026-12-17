// RESPONSIBILITY: Global authorization runtime module providing Redis/In-Memory cache + centralized guard verification.
// FLOW: AppModule -> CoreAuthorizationModule -> Guards & Mutation Repositories

import { Global, Module, type DynamicModule } from '@nestjs/common';

import {
  CORE_AUTH_CACHE,
  InMemoryAuthCacheAdapter,
  type CoreAuthCachePort,
} from '@/core/authorization/services/core-auth-cache.port.js';
import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

@Global()
@Module({
  providers: [
    {
      provide: CORE_AUTH_CACHE,
      useFactory: () => new InMemoryAuthCacheAdapter(),
    },
    CoreAuthorizationContextService,
  ],
  exports: [CORE_AUTH_CACHE, CoreAuthorizationContextService],
})
export class CoreAuthorizationModule {
  static register(cache?: CoreAuthCachePort): DynamicModule {
    return {
      module: CoreAuthorizationModule,
      global: true,
      providers: [
        {
          provide: CORE_AUTH_CACHE,
          useValue: cache ?? new InMemoryAuthCacheAdapter(),
        },
        CoreAuthorizationContextService,
      ],
      exports: [CORE_AUTH_CACHE, CoreAuthorizationContextService],
    };
  }
}
