// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-coupons.
// FLOW: admin domain aggregator module -> MembersCouponsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminMembersCouponsQueryController } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-controllers/admin-members-coupons-query.controller.js';
import { AdminMembersCouponsCommandController } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-controllers/admin-members-coupons-command.controller.js';
import { AdminMembersCouponsMapper } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';
import { AdminMembersCouponsRepository } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons.repository.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';

@Module({
  controllers: [AdminMembersCouponsQueryController, AdminMembersCouponsCommandController],
  providers: [AdminMembersCouponsMapper, AdminMembersCouponsRepository, AdminMembersCouponsService],
  exports: [AdminMembersCouponsService],
})
export class MembersCouponsModule {}
