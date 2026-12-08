// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-directory.
import { Module } from '@nestjs/common';
import {
  AdminMembersDirectoryCommandController,
  AdminMembersDirectoryQueryController,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory.controller.js';
import { AdminMembersDirectoryMapper } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { AdminMembersDirectoryRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory.repository.js';
import { AdminMembersDirectoryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory.service.js';

@Module({
  controllers: [AdminMembersDirectoryQueryController, AdminMembersDirectoryCommandController],
  providers: [AdminMembersDirectoryMapper, AdminMembersDirectoryRepository, AdminMembersDirectoryService],
  exports: [AdminMembersDirectoryService],
})
export class MembersDirectoryModule {}
