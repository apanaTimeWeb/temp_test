// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-enquiries (Rule 0A.2).
// FLOW: MembersEnquiriesModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersEnquiriesCommandController,
  ManagerMembersEnquiriesQueryController,
} from './enquiries-controllers/manager-members-enquiries.controller.ts';
import { ManagerMembersEnquiriesRepository } from './enquiries-repositories/manager-members-enquiries.repository.ts';
import { ManagerMembersEnquiriesService } from './enquiries-services/manager-members-enquiries.service.ts';

@Module({
  controllers: [ManagerMembersEnquiriesQueryController, ManagerMembersEnquiriesCommandController],
  providers: [ManagerMembersEnquiriesRepository, ManagerMembersEnquiriesService],
  exports: [ManagerMembersEnquiriesService],
})
export class MembersEnquiriesModule {}
