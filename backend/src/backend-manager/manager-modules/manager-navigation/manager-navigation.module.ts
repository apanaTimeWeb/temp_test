// RESPONSIBILITY: Tier-3 domain aggregator for manager-navigation (Rule 2, Rule 0A.2).
// FLOW: BackendManagerModule -> ManagerNavigationModule -> ManagerNavigationShellModule

import { Module } from '@nestjs/common';

import { ManagerNavigationShellModule } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell.module.js';

@Module({
  imports: [ManagerNavigationShellModule],
  exports: [ManagerNavigationShellModule],
})
export class ManagerNavigationModule {}
