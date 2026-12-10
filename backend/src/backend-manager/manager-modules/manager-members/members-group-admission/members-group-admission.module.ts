// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-group-admission (Rule 0A.2).
// FLOW: manager domain aggregator module -> MembersGroupAdmissionModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerMembersGroupAdmissionQueryController } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-controllers/manager-members-group-admission-query.controller.js';
import { ManagerMembersGroupAdmissionCommandController } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-controllers/manager-members-group-admission-command.controller.js';
import { ManagerMembersGroupAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission.repository.js';
import { ManagerMembersGroupAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission.service.js';

@Module({
  controllers: [ManagerMembersGroupAdmissionQueryController, ManagerMembersGroupAdmissionCommandController],
  providers: [ManagerMembersGroupAdmissionRepository, ManagerMembersGroupAdmissionService],
  exports: [ManagerMembersGroupAdmissionService],
})
export class MembersGroupAdmissionModule {}
