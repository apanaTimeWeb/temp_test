// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-blacklist.
import { Module } from '@nestjs/common';
import {
  AdminMembersBlacklistCommandController,
  AdminMembersBlacklistQueryController,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-controllers/admin-members-blacklist.controller.js';
import { AdminMembersBlacklistMapper } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';
import { AdminMembersBlacklistRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist.repository.js';
import { AdminMembersBlacklistService } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-services/admin-members-blacklist.service.js';

@Module({
  controllers: [AdminMembersBlacklistQueryController, AdminMembersBlacklistCommandController],
  providers: [AdminMembersBlacklistMapper, AdminMembersBlacklistRepository, AdminMembersBlacklistService],
  exports: [AdminMembersBlacklistService],
})
export class MembersBlacklistModule {}
