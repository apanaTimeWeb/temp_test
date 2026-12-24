// RESPONSIBILITY: Autonomous NestJS sub-module definition for libraries-profile-configuration.
// FLOW: superadmin domain aggregator module -> LibrariesProfileConfigurationModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';

import { SuperadminLibrariesProfileConfigurationAvatarController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-controllers/superadmin-libraries-profile-configuration-avatar.controller.js';
import { SuperadminLibrariesProfileConfigurationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-controllers/superadmin-libraries-profile-configuration-command.controller.js';
import { SuperadminLibrariesProfileConfigurationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-controllers/superadmin-libraries-profile-configuration-query.controller.js';
import { SuperadminLibrariesProfileConfigurationRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration.repository.js';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.js';
import { SuperadminLibrariesProfileConfigurationLibraryProfileQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-query.service.js';
import { SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminLibrariesProfileConfigurationAvatarController,
    SuperadminLibrariesProfileConfigurationCommandController,
    SuperadminLibrariesProfileConfigurationQueryController,
  ],
  providers: [
    SuperadminLibrariesProfileConfigurationAuthorizationService,
    SuperadminLibrariesProfileConfigurationRepository,
    {
      provide: SuperadminLibrariesProfileConfigurationLibraryProfileQueryService,
      inject: [
        SuperadminLibrariesProfileConfigurationAuthorizationService,
        SuperadminLibrariesProfileConfigurationRepository,
      ],
      useFactory: (
        auth: SuperadminLibrariesProfileConfigurationAuthorizationService,
        repo: SuperadminLibrariesProfileConfigurationRepository,
      ) => new SuperadminLibrariesProfileConfigurationLibraryProfileQueryService(auth, repo),
    },
    {
      provide: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService,
      inject: [
        SuperadminLibrariesProfileConfigurationAuthorizationService,
        SuperadminLibrariesProfileConfigurationRepository,
      ],
      useFactory: (
        auth: SuperadminLibrariesProfileConfigurationAuthorizationService,
        repo: SuperadminLibrariesProfileConfigurationRepository,
      ) => new SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService(auth, repo),
    },
  ],
  exports: [SuperadminLibrariesProfileConfigurationAuthorizationService],
})
export class LibrariesProfileConfigurationModule {}
