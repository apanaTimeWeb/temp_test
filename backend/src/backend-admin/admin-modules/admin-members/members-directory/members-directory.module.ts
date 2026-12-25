// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-directory.
// FLOW: admin domain aggregator module -> MembersDirectoryModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminMembersDirectoryMetadataController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-metadata.controller.js';
import { AdminMembersDirectoryQueryController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-query.controller.js';
import { AdminMembersDirectoryCommandController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-command.controller.js';
import { AdminMembersDirectoryMapper } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { AdminMembersDirectoryMetadataRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.js';
import { AdminMembersDirectoryRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory.repository.js';
import { AdminMembersDirectoryMetadataService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory-metadata.service.js';
import { AdminMembersDirectoryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory.service.js';

@Module({
  // Register literal metadata-options and renewal-reminders routes strictly BEFORE :id routes in QueryController/CommandController.
  controllers: [AdminMembersDirectoryMetadataController, AdminMembersDirectoryQueryController, AdminMembersDirectoryCommandController],
  providers: [
    AdminMembersDirectoryMapper,
    AdminMembersDirectoryRepository,
    AdminMembersDirectoryService,
    AdminMembersDirectoryMetadataRepository,
    AdminMembersDirectoryMetadataService,
  ],
  exports: [AdminMembersDirectoryService, AdminMembersDirectoryMetadataService],
})
export class MembersDirectoryModule {}
