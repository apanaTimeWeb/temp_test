// RESPONSIBILITY: Autonomous NestJS module for manager-navigation/navigation-shell (Rule 2).
// FLOW: ManagerNavigationModule -> ManagerNavigationShellModule -> Controller -> Service

import { Module } from '@nestjs/common';

import { ManagerNavigationShellController } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-controllers/manager-navigation-shell.controller.js';
import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';

@Module({
  controllers: [ManagerNavigationShellController],
  providers: [ManagerNavigationShellService],
  exports: [ManagerNavigationShellService],
})
export class ManagerNavigationShellModule {}
