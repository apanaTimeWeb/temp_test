// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-alumni (Rule 0A.2).
// FLOW: manager domain aggregator module -> MembersAlumniModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerMembersAlumniCommandController } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-controllers/manager-members-alumni-command.controller.js';
import { ManagerMembersAlumniQueryController } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-controllers/manager-members-alumni-query.controller.js';
import { ManagerMembersAlumniReadRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-read.repository.js';
import { ManagerMembersAlumniRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni.repository.js';
import { ManagerMembersAlumniService } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni.service.js';

@Module({
  controllers: [ManagerMembersAlumniQueryController, ManagerMembersAlumniCommandController],
  providers: [
    ManagerMembersAlumniReadRepository,
    ManagerMembersAlumniRepository,
    ManagerMembersAlumniService,
  ],
  exports: [ManagerMembersAlumniService],
})
export class MembersAlumniModule {}
