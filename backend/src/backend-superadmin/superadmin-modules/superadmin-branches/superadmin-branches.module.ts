// RESPONSIBILITY: Pure NestJS Domain Aggregator Module for superadmin-branches (Rule 0A.2 Domain Quarantine).
// FLOW: Host AppModule -> superadmin-branches.module.ts -> BranchesOverviewModule.

import { Module } from '@nestjs/common';
import { BranchesOverviewModule } from './branches-overview/branches-overview.module.ts';

@Module({
  imports: [BranchesOverviewModule],
  exports: [BranchesOverviewModule],
})
export class SuperadminBranchesModule {}
