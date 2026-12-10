// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-enquiries.
// FLOW: admin domain aggregator module -> MembersEnquiriesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminMembersEnquiriesQueryController } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-controllers/admin-members-enquiries-query.controller.js';
import { AdminMembersEnquiriesCommandController } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-controllers/admin-members-enquiries-command.controller.js';
import { AdminMembersEnquiriesMapper } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';
import { AdminMembersEnquiriesRepository } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries.repository.js';
import { AdminMembersEnquiriesService } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries.service.js';

@Module({
  controllers: [AdminMembersEnquiriesQueryController, AdminMembersEnquiriesCommandController],
  providers: [AdminMembersEnquiriesMapper, AdminMembersEnquiriesRepository, AdminMembersEnquiriesService],
  exports: [AdminMembersEnquiriesService],
})
export class MembersEnquiriesModule {}
