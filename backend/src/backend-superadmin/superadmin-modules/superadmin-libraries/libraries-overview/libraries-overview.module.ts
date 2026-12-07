// Register the directory controller when the host supplies a bound and authorized library runtime.
import { Module, type DynamicModule } from '@nestjs/common';
import type { VerifiedPlatformIdentityPort } from '../../../../core/authorization/services/core-platform-command-policy.service.ts';
import { CoreApiExceptionFilter } from '../../../../core/http/filters/core-api-exception.filter.ts';
import { CorePlatformRequestService } from '../../../../core/http/services/core-platform-request.service.ts';
import { CorePlatformJwtGuard, PLATFORM_IDENTITY } from '../../../../core/identity/guards/core-platform-jwt.guard.ts';
import { LibraryDirectoryQueryController } from './overview-controllers/superadmin-libraries-overview-query.controller.ts';
import { LibraryDirectoryQueryService } from './overview-services/superadmin-libraries-overview-library-directory-query.service.ts';
import type { LibraryRuntime } from './overview-services/superadmin-libraries-overview-runtime.factory.ts';

import { DIRECTORY_RUNTIME, LibraryDirectoryCommandController } from './overview-controllers/superadmin-libraries-overview-command.controller.ts';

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
