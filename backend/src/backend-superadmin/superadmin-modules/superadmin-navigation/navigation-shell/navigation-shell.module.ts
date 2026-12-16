// RESPONSIBILITY: Autonomous NestJS submodule for superadmin-navigation/navigation-shell.
import { Module } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { SuperadminNavigationShellCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-controllers/superadmin-navigation-shell-command.controller.js';
import { SuperadminNavigationShellQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-controllers/superadmin-navigation-shell-query.controller.js';
import { SuperadminNavigationShellRepository } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell.repository.js';
import { SuperadminNavigationShellService } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-services/superadmin-navigation-shell.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminNavigationShellQueryController,
    SuperadminNavigationShellCommandController,
  ],
  providers: [
    {
      provide: SuperadminNavigationShellRepository,
      inject: [DataSource, { token: CoreAuthorizationContextService, optional: true }],
      useFactory: (dataSource: DataSource, authContext?: CoreAuthorizationContextService) =>
        new SuperadminNavigationShellRepository(dataSource, authContext),
    },
    {
      provide: SuperadminNavigationShellService,
      inject: [SuperadminNavigationShellRepository],
      useFactory: (repo: SuperadminNavigationShellRepository) => new SuperadminNavigationShellService(repo),
    },
  ],
  exports: [SuperadminNavigationShellService],
})
export class NavigationShellModule {}
