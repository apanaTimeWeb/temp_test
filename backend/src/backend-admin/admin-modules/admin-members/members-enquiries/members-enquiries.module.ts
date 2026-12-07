// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-enquiries.
import { Module } from '@nestjs/common';
import {
  AdminMembersEnquiriesCommandController,
  AdminMembersEnquiriesQueryController,
} from './enquiries-controllers/admin-members-enquiries.controller.ts';
import { AdminMembersEnquiriesMapper } from './enquiries-mappers/admin-members-enquiries.mapper.ts';
import { AdminMembersEnquiriesRepository } from './enquiries-repositories/admin-members-enquiries.repository.ts';
import { AdminMembersEnquiriesService } from './enquiries-services/admin-members-enquiries.service.ts';

@Module({
  controllers: [AdminMembersEnquiriesQueryController, AdminMembersEnquiriesCommandController],
  providers: [AdminMembersEnquiriesMapper, AdminMembersEnquiriesRepository, AdminMembersEnquiriesService],
  exports: [AdminMembersEnquiriesService],
})
export class MembersEnquiriesModule {}
