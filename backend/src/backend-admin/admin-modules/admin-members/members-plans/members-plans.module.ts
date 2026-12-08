// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-plans.
import { Module } from '@nestjs/common';
import {
  AdminMembersPlansCommandController,
  AdminMembersPlansQueryController,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-controllers/admin-members-plans.controller.js';
import { AdminMembersPlansMapper } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans.mapper.js';
import { AdminMembersPlansRepository } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans.repository.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';

@Module({
  controllers: [AdminMembersPlansQueryController, AdminMembersPlansCommandController],
  providers: [AdminMembersPlansMapper, AdminMembersPlansRepository, AdminMembersPlansService],
  exports: [AdminMembersPlansService],
})
export class MembersPlansModule {}
