// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-new-admission (Rule 0A.2).
// FLOW: MembersNewAdmissionModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersNewAdmissionCommandController,
  ManagerMembersNewAdmissionQueryController,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-controllers/manager-members-new-admission.controller.js';
import { ManagerMembersNewAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission.repository.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';

@Module({
  controllers: [ManagerMembersNewAdmissionQueryController, ManagerMembersNewAdmissionCommandController],
  providers: [ManagerMembersNewAdmissionRepository, ManagerMembersNewAdmissionService],
  exports: [ManagerMembersNewAdmissionService, ManagerMembersNewAdmissionRepository],
})
export class MembersNewAdmissionModule {}
