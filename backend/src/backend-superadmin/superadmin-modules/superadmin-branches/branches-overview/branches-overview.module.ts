// RESPONSIBILITY: Autonomous NestJS sub-module definition for branches-overview (Rule 0A.2).
// FLOW: SuperadminBranchesModule -> branches-overview.module.ts -> Controllers & Services.

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SuperadminBranchesOverviewBranchEntity } from './overview-repositories/superadmin-branches-overview-branch.entity.ts';
import { SuperadminBranchesOverviewManagerAssignmentEntity } from './overview-repositories/superadmin-branches-overview-manager-assignment.entity.ts';
import { SuperadminBranchesOverviewAuthorizationService } from './overview-services/superadmin-branches-overview-authorization.service.ts';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SuperadminBranchesOverviewBranchEntity,
      SuperadminBranchesOverviewManagerAssignmentEntity,
    ]),
  ],
  providers: [SuperadminBranchesOverviewAuthorizationService],
  exports: [SuperadminBranchesOverviewAuthorizationService],
})
export class BranchesOverviewModule {}
