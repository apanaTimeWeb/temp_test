// RESPONSIBILITY: Autonomous NestJS sub-module definition for libraries-onboarding-setup.
// FLOW: superadmin domain aggregator module -> LibrariesOnboardingSetupModule -> controllers/providers

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';

import { SuperadminLibrariesOnboardingSetupOnboardingStateEntity } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-onboarding-state.entity.js';
import { SuperadminLibrariesOnboardingSetupStateRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-state.repository.js';
import { SuperadminLibrariesOnboardingSetupCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-controllers/superadmin-libraries-onboarding-setup-command.controller.js';
import { SuperadminLibrariesOnboardingSetupQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-controllers/superadmin-libraries-onboarding-setup-query.controller.js';
import { SuperadminLibrariesOnboardingSetupAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';
import { SuperadminLibrariesOnboardingSetupOnboardingSaveService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.js';
import { SuperadminLibrariesOnboardingSetupOnboardingStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.js';

@Module({
  imports: [
    SuperadminCoreModule,
    TypeOrmModule.forFeature([SuperadminLibrariesOnboardingSetupOnboardingStateEntity]),
  ],
  controllers: [
    SuperadminLibrariesOnboardingSetupCommandController,
    SuperadminLibrariesOnboardingSetupQueryController,
  ],
  providers: [
    SuperadminLibrariesOnboardingSetupAuthorizationService,
    SuperadminLibrariesOnboardingSetupStateRepository,
    {
      provide: SuperadminLibrariesOnboardingSetupOnboardingSaveService,
      inject: [SuperadminLibrariesOnboardingSetupAuthorizationService, SuperadminLibrariesOnboardingSetupStateRepository],
      useFactory: (auth: SuperadminLibrariesOnboardingSetupAuthorizationService, repo: SuperadminLibrariesOnboardingSetupStateRepository) =>
        new SuperadminLibrariesOnboardingSetupOnboardingSaveService(auth, repo),
    },
    {
      provide: SuperadminLibrariesOnboardingSetupOnboardingStateQueryService,
      inject: [SuperadminLibrariesOnboardingSetupAuthorizationService, SuperadminLibrariesOnboardingSetupStateRepository],
      useFactory: (auth: SuperadminLibrariesOnboardingSetupAuthorizationService, repo: SuperadminLibrariesOnboardingSetupStateRepository) =>
        new SuperadminLibrariesOnboardingSetupOnboardingStateQueryService(auth, repo),
    },
  ],
  exports: [SuperadminLibrariesOnboardingSetupAuthorizationService],
})
export class LibrariesOnboardingSetupModule {}
