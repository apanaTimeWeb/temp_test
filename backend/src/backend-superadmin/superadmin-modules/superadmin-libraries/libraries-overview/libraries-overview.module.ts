// RESPONSIBILITY: Superadmin module artifact for libraries-overview.module.ts.
// Register the directory controller when the host supplies a bound and authorized library runtime.
import { Module, type DynamicModule } from '@nestjs/common';
import type { VerifiedPlatformIdentityPort } from '@/core/authorization/services/core-platform-command-policy.service.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { CorePlatformRequestService } from '@/core/http/services/core-platform-request.service.js';
import { CorePlatformJwtGuard, PLATFORM_IDENTITY } from '@/core/identity/guards/core-platform-jwt.guard.js';
import { LibraryDirectoryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-controllers/superadmin-libraries-overview-query.controller.js';
import { LibraryDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-library-directory-query.service.js';
import type { LibraryRuntime } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-runtime.factory.js';

import { DIRECTORY_RUNTIME, LibraryDirectoryCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-controllers/superadmin-libraries-overview-command.controller.js';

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
