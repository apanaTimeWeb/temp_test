// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-enquiries.
import { Module } from '@nestjs/common';
import {
  AdminMembersEnquiriesCommandController,
  AdminMembersEnquiriesQueryController,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-controllers/admin-members-enquiries.controller.js';
import { AdminMembersEnquiriesMapper } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';
import { AdminMembersEnquiriesRepository } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries.repository.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';

@Module({
  controllers: [AdminMembersEnquiriesQueryController, AdminMembersEnquiriesCommandController],
  providers: [AdminMembersEnquiriesMapper, AdminMembersEnquiriesRepository, AdminMembersEnquiriesService],
  exports: [AdminMembersEnquiriesService],
})
export class MembersEnquiriesModule {}
