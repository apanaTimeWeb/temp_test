// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-group-admission (Rule 0A.2).
// FLOW: MembersGroupAdmissionModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersGroupAdmissionCommandController,
  ManagerMembersGroupAdmissionQueryController,
} from './group-admission-controllers/manager-members-group-admission.controller.ts';
import { ManagerMembersGroupAdmissionRepository } from './group-admission-repositories/manager-members-group-admission.repository.ts';
import { ManagerMembersGroupAdmissionService } from './group-admission-services/manager-members-group-admission.service.ts';

@Module({
  controllers: [ManagerMembersGroupAdmissionQueryController, ManagerMembersGroupAdmissionCommandController],
  providers: [ManagerMembersGroupAdmissionRepository, ManagerMembersGroupAdmissionService],
  exports: [ManagerMembersGroupAdmissionService],
})
export class MembersGroupAdmissionModule {}
