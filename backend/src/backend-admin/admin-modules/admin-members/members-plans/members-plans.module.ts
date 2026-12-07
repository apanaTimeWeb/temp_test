// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-plans.
import { Module } from '@nestjs/common';
import {
  AdminMembersPlansCommandController,
  AdminMembersPlansQueryController,
} from './plans-controllers/admin-members-plans.controller.ts';
import { AdminMembersPlansMapper } from './plans-mappers/admin-members-plans.mapper.ts';
import { AdminMembersPlansRepository } from './plans-repositories/admin-members-plans.repository.ts';
import { AdminMembersPlansService } from './plans-services/admin-members-plans.service.ts';

@Module({
  controllers: [AdminMembersPlansQueryController, AdminMembersPlansCommandController],
  providers: [AdminMembersPlansMapper, AdminMembersPlansRepository, AdminMembersPlansService],
  exports: [AdminMembersPlansService],
})
export class MembersPlansModule {}
