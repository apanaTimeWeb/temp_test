// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-alumni (Rule 0A.2).
// FLOW: MembersAlumniModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersAlumniCommandController,
  ManagerMembersAlumniQueryController,
} from './alumni-controllers/manager-members-alumni.controller.ts';
import { ManagerMembersAlumniRepository } from './alumni-repositories/manager-members-alumni.repository.ts';
import { ManagerMembersAlumniService } from './alumni-services/manager-members-alumni.service.ts';

@Module({
  controllers: [ManagerMembersAlumniQueryController, ManagerMembersAlumniCommandController],
  providers: [ManagerMembersAlumniRepository, ManagerMembersAlumniService],
  exports: [ManagerMembersAlumniService],
})
export class MembersAlumniModule {}
