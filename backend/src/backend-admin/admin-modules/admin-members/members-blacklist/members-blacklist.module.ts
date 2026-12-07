// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-blacklist.
import { Module } from '@nestjs/common';
import {
  AdminMembersBlacklistCommandController,
  AdminMembersBlacklistQueryController,
} from './blacklist-controllers/admin-members-blacklist.controller.ts';
import { AdminMembersBlacklistMapper } from './blacklist-mappers/admin-members-blacklist.mapper.ts';
import { AdminMembersBlacklistRepository } from './blacklist-repositories/admin-members-blacklist.repository.ts';
import { AdminMembersBlacklistService } from './blacklist-services/admin-members-blacklist.service.ts';

@Module({
  controllers: [AdminMembersBlacklistQueryController, AdminMembersBlacklistCommandController],
  providers: [AdminMembersBlacklistMapper, AdminMembersBlacklistRepository, AdminMembersBlacklistService],
  exports: [AdminMembersBlacklistService],
})
export class MembersBlacklistModule {}
