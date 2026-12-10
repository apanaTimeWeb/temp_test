// RESPONSIBILITY: Pure NestJS Domain Aggregator Module for superadmin-branches (Rule 0A.2 Domain Quarantine).
// FLOW: superadmin domain aggregator module -> SuperadminBranchesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { BranchesOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/branches-overview.module.js';

@Module({
  imports: [BranchesOverviewModule],
  exports: [BranchesOverviewModule],
})
export class SuperadminBranchesModule {}
