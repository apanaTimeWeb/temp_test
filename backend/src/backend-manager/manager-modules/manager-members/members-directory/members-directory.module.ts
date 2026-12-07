// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-directory (Rule 0A.2).
// FLOW: MembersDirectoryModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersDirectoryCommandController,
  ManagerMembersDirectoryQueryController,
} from './directory-controllers/manager-members-directory.controller.ts';
import { ManagerMembersDirectoryRepository } from './directory-repositories/manager-members-directory.repository.ts';
import { ManagerMembersDirectoryService } from './directory-services/manager-members-directory.service.ts';

@Module({
  controllers: [ManagerMembersDirectoryQueryController, ManagerMembersDirectoryCommandController],
  providers: [ManagerMembersDirectoryRepository, ManagerMembersDirectoryService],
  exports: [ManagerMembersDirectoryService],
})
export class MembersDirectoryModule {}
