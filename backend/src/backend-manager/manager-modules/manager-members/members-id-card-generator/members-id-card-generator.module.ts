// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-id-card-generator (Rule 0A.2).
// FLOW: MembersIdCardGeneratorModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersIdCardGeneratorCommandController,
  ManagerMembersIdCardGeneratorQueryController,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-controllers/manager-members-id-card-generator.controller.js';
import { ManagerMembersIdCardGeneratorRepository } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator.repository.js';
import { ManagerMembersIdCardGeneratorService } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator.service.js';

@Module({
  controllers: [ManagerMembersIdCardGeneratorQueryController, ManagerMembersIdCardGeneratorCommandController],
  providers: [ManagerMembersIdCardGeneratorRepository, ManagerMembersIdCardGeneratorService],
  exports: [ManagerMembersIdCardGeneratorService],
})
export class MembersIdCardGeneratorModule {}
