// RESPONSIBILITY: Domain module aggregator for superadmin-navigation.
import { Module } from '@nestjs/common';

import { NavigationShellModule } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell.module.js';

@Module({
  imports: [NavigationShellModule],
  exports: [NavigationShellModule],
})
export class SuperadminNavigationModule {}
