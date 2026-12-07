// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-new-admission (Rule 0A.2).
// FLOW: MembersNewAdmissionModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersNewAdmissionCommandController,
  ManagerMembersNewAdmissionQueryController,
} from './new-admission-controllers/manager-members-new-admission.controller.ts';
import { ManagerMembersNewAdmissionRepository } from './new-admission-repositories/manager-members-new-admission.repository.ts';
import { ManagerMembersNewAdmissionService } from './new-admission-services/manager-members-new-admission.service.ts';

@Module({
  controllers: [ManagerMembersNewAdmissionQueryController, ManagerMembersNewAdmissionCommandController],
  providers: [ManagerMembersNewAdmissionRepository, ManagerMembersNewAdmissionService],
  exports: [ManagerMembersNewAdmissionService, ManagerMembersNewAdmissionRepository],
})
export class MembersNewAdmissionModule {}
