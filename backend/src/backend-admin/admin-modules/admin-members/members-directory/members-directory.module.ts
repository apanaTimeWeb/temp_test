// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-directory.
import { Module } from '@nestjs/common';
import {
  AdminMembersDirectoryCommandController,
  AdminMembersDirectoryQueryController,
} from './directory-controllers/admin-members-directory.controller.ts';
import { AdminMembersDirectoryMapper } from './directory-mappers/admin-members-directory.mapper.ts';
import { AdminMembersDirectoryRepository } from './directory-repositories/admin-members-directory.repository.ts';
import { AdminMembersDirectoryService } from './directory-services/admin-members-directory.service.ts';

@Module({
  controllers: [AdminMembersDirectoryQueryController, AdminMembersDirectoryCommandController],
  providers: [AdminMembersDirectoryMapper, AdminMembersDirectoryRepository, AdminMembersDirectoryService],
  exports: [AdminMembersDirectoryService],
})
export class MembersDirectoryModule {}
