// RESPONSIBILITY: Autonomous NestJS sub-module definition for branches-overview (Rule 0A.2).
// FLOW: SuperadminBranchesModule -> branches-overview.module.ts -> Controllers & Services.

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { SuperadminBranchesOverviewManagerAssignmentEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';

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
