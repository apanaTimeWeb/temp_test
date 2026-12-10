// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-enquiries (Rule 0A.2).
// FLOW: manager domain aggregator module -> MembersEnquiriesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerMembersEnquiriesQueryController } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-controllers/manager-members-enquiries-query.controller.js';
import { ManagerMembersEnquiriesCommandController } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-controllers/manager-members-enquiries-command.controller.js';
import { ManagerMembersEnquiriesRepository } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries.repository.js';
import { ManagerMembersEnquiriesService } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries.service.js';

@Module({
  controllers: [ManagerMembersEnquiriesQueryController, ManagerMembersEnquiriesCommandController],
  providers: [ManagerMembersEnquiriesRepository, ManagerMembersEnquiriesService],
  exports: [ManagerMembersEnquiriesService],
})
export class MembersEnquiriesModule {}
