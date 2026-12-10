// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-new-admission (Rule 0A.2).
// FLOW: manager domain aggregator module -> MembersNewAdmissionModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerMembersNewAdmissionQueryController } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-controllers/manager-members-new-admission-query.controller.js';
import { ManagerMembersNewAdmissionCommandController } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-controllers/manager-members-new-admission-command.controller.js';
import { ManagerMembersNewAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission.repository.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';

@Module({
  controllers: [ManagerMembersNewAdmissionQueryController, ManagerMembersNewAdmissionCommandController],
  providers: [ManagerMembersNewAdmissionRepository, ManagerMembersNewAdmissionService],
  exports: [ManagerMembersNewAdmissionService, ManagerMembersNewAdmissionRepository],
})
export class MembersNewAdmissionModule {}
