// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-id-card-generator (Rule 0A.2).
// FLOW: MembersIdCardGeneratorModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersIdCardGeneratorCommandController,
  ManagerMembersIdCardGeneratorQueryController,
} from './id-card-generator-controllers/manager-members-id-card-generator.controller.ts';
import { ManagerMembersIdCardGeneratorRepository } from './id-card-generator-repositories/manager-members-id-card-generator.repository.ts';
import { ManagerMembersIdCardGeneratorService } from './id-card-generator-services/manager-members-id-card-generator.service.ts';

@Module({
  controllers: [ManagerMembersIdCardGeneratorQueryController, ManagerMembersIdCardGeneratorCommandController],
  providers: [ManagerMembersIdCardGeneratorRepository, ManagerMembersIdCardGeneratorService],
  exports: [ManagerMembersIdCardGeneratorService],
})
export class MembersIdCardGeneratorModule {}
