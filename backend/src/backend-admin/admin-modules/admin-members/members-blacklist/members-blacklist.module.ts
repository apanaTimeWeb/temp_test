// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-blacklist.
// FLOW: admin domain aggregator module -> MembersBlacklistModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminMembersBlacklistQueryController } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-controllers/admin-members-blacklist-query.controller.js';
import { AdminMembersBlacklistCommandController } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-controllers/admin-members-blacklist-command.controller.js';
import { AdminMembersBlacklistMapper } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';
import { AdminMembersBlacklistRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist.repository.js';
import { AdminMembersBlacklistService } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-services/admin-members-blacklist.service.js';

@Module({
  controllers: [AdminMembersBlacklistQueryController, AdminMembersBlacklistCommandController],
  providers: [AdminMembersBlacklistMapper, AdminMembersBlacklistRepository, AdminMembersBlacklistService],
  exports: [AdminMembersBlacklistService],
})
export class MembersBlacklistModule {}
