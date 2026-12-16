// RESPONSIBILITY: Autonomous NestJS sub-module definition for branches-overview (Rule 0A.2).
// FLOW: superadmin domain aggregator module -> BranchesOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';

import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { SuperadminBranchesOverviewManagerAssignmentEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.js';
import { SuperadminBranchesOverviewRuntimeRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime.repository.js';
import { SuperadminBranchesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-search.repository.js';
import { SuperadminBranchesOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-controllers/superadmin-branches-overview-command.controller.js';
import { SuperadminBranchesOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-controllers/superadmin-branches-overview-query.controller.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewBranchCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import { SuperadminBranchesOverviewBranchCloseService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import { SuperadminBranchesOverviewManagerTransferService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';
import { SuperadminBranchesOverviewBranchUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-update.service.js';
import { SuperadminBranchesOverviewBranchStatusService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-status.service.js';
import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import { SuperadminBranchesOverviewLibraryLookupQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-library-lookup-query.service.js';

@Module({
  imports: [
    SuperadminCoreModule,
    TypeOrmModule.forFeature([
      SuperadminBranchesOverviewBranchEntity,
      SuperadminBranchesOverviewManagerAssignmentEntity,
    ]),
  ],
  controllers: [SuperadminBranchesOverviewCommandController, SuperadminBranchesOverviewQueryController],
  providers: [
    SuperadminBranchesOverviewAuthorizationService,
    SuperadminBranchesOverviewRuntimeRepository,
    SuperadminBranchesOverviewSearchRepository,
    SuperadminBranchesOverviewLibraryLookupQueryService,
    {
      provide: SuperadminBranchesOverviewBranchDirectoryQueryService,
      inject: [SuperadminBranchesOverviewAuthorizationService, SuperadminBranchesOverviewRuntimeRepository],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, repo: SuperadminBranchesOverviewRuntimeRepository) =>
        new SuperadminBranchesOverviewBranchDirectoryQueryService(auth, repo),
    },
    {
      provide: SuperadminBranchesOverviewBranchCreateService,
      inject: [SuperadminBranchesOverviewAuthorizationService, SuperadminBranchesOverviewRuntimeRepository],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, repo: SuperadminBranchesOverviewRuntimeRepository) =>
        new SuperadminBranchesOverviewBranchCreateService(auth, repo),
    },
    {
      provide: SuperadminBranchesOverviewBranchCloseService,
      inject: [SuperadminBranchesOverviewAuthorizationService, SuperadminBranchesOverviewRuntimeRepository],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, repo: SuperadminBranchesOverviewRuntimeRepository) =>
        new SuperadminBranchesOverviewBranchCloseService(auth, repo),
    },
    {
      provide: SuperadminBranchesOverviewManagerTransferService,
      inject: [SuperadminBranchesOverviewAuthorizationService, SuperadminBranchesOverviewRuntimeRepository],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, repo: SuperadminBranchesOverviewRuntimeRepository) =>
        new SuperadminBranchesOverviewManagerTransferService(auth, repo),
    },
    {
      provide: SuperadminBranchesOverviewBranchUpdateService,
      inject: [SuperadminBranchesOverviewAuthorizationService, SuperadminBranchesOverviewRuntimeRepository],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, repo: SuperadminBranchesOverviewRuntimeRepository) =>
        new SuperadminBranchesOverviewBranchUpdateService(auth, repo),
    },
    {
      provide: SuperadminBranchesOverviewBranchStatusService,
      inject: [SuperadminBranchesOverviewAuthorizationService, SuperadminBranchesOverviewRuntimeRepository],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, repo: SuperadminBranchesOverviewRuntimeRepository) =>
        new SuperadminBranchesOverviewBranchStatusService(auth, repo),
    },
  ],
  exports: [SuperadminBranchesOverviewAuthorizationService],
})
export class BranchesOverviewModule {}
