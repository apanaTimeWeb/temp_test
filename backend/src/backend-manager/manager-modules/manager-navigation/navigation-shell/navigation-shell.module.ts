// RESPONSIBILITY: Autonomous NestJS module for manager-navigation/navigation-shell (Rules 2, 48, 89).
// FLOW: ManagerNavigationModule -> ManagerNavigationShellModule -> Query/Command Controllers -> Service -> Read/Write Repositories

import { Module } from '@nestjs/common';

import { ManagerNavigationShellCommandController } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-controllers/manager-navigation-shell-command.controller.js';
import { ManagerNavigationShellQueryController } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-controllers/manager-navigation-shell-query.controller.js';
import { ManagerNavigationShellReadRepository } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-repositories/manager-navigation-shell-read.repository.js';
import { ManagerNavigationShellWriteRepository } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-repositories/manager-navigation-shell-write.repository.js';
import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';

@Module({
  controllers: [
    ManagerNavigationShellQueryController,
    ManagerNavigationShellCommandController,
  ],
  providers: [
    ManagerNavigationShellReadRepository,
    ManagerNavigationShellWriteRepository,
    ManagerNavigationShellService,
  ],
  exports: [ManagerNavigationShellService],
})
export class ManagerNavigationShellModule {}
