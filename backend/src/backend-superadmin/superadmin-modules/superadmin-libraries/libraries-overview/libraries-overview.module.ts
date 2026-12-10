// RESPONSIBILITY: NestJS module wiring for libraries-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> LibrariesOverviewModule -> controllers/providers

// Register the directory controller when the host supplies a bound and authorized library runtime.

import { Module, type DynamicModule } from '@nestjs/common';

import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { CorePlatformRequestService } from '@/core/http/services/core-platform-request.service.js';
import { CorePlatformJwtGuard, PLATFORM_IDENTITY } from '@/core/identity/guards/core-platform-jwt.guard.js';

import { LibraryDirectoryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-controllers/superadmin-libraries-overview-query.controller.js';
import { LibraryDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-library-directory-query.service.js';
import { DIRECTORY_RUNTIME, LibraryDirectoryCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-controllers/superadmin-libraries-overview-command.controller.js';

import type { VerifiedPlatformIdentityPort } from '@/core/authorization/services/core-platform-command-policy.service.js';
import type { LibraryRuntime } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-runtime.factory.js';

@Module({})
export class LibrariesOverviewModule {
  static register(identity: VerifiedPlatformIdentityPort, requests: CorePlatformRequestService, runtime: LibraryRuntime): DynamicModule {
    return {
      module: LibrariesOverviewModule,
      controllers: [LibraryDirectoryQueryController, LibraryDirectoryCommandController],
      providers: [
        {provide:CorePlatformRequestService,useValue:requests},
        {provide:DIRECTORY_RUNTIME,useValue:runtime},
        { provide: PLATFORM_IDENTITY, useValue: identity },
        { provide: LibraryDirectoryQueryService, useValue: new LibraryDirectoryQueryService(requests, runtime) },
        CorePlatformJwtGuard,
        CoreApiExceptionFilter,
      ],
    };
  }
}
