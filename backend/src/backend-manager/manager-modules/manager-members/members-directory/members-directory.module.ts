// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-directory (Rule 0A.2).
// FLOW: manager domain aggregator module -> MembersDirectoryModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerMembersDirectoryQueryController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-query.controller.js';
import { ManagerMembersDirectoryCommandController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-command.controller.js';
import { ManagerMembersDirectoryRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory.repository.js';
import { ManagerMembersDirectoryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory.service.js';

@Module({
  controllers: [ManagerMembersDirectoryQueryController, ManagerMembersDirectoryCommandController],
  providers: [ManagerMembersDirectoryRepository, ManagerMembersDirectoryService],
  exports: [ManagerMembersDirectoryService],
})
export class MembersDirectoryModule {}
