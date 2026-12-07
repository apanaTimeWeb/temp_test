// RESPONSIBILITY: Autonomous NestJS sub-module definition for members-coupons.
import { Module } from '@nestjs/common';
import {
  AdminMembersCouponsCommandController,
  AdminMembersCouponsQueryController,
} from './coupons-controllers/admin-members-coupons.controller.ts';
import { AdminMembersCouponsMapper } from './coupons-mappers/admin-members-coupons.mapper.ts';
import { AdminMembersCouponsRepository } from './coupons-repositories/admin-members-coupons.repository.ts';
import { AdminMembersCouponsService } from './coupons-services/admin-members-coupons.service.ts';

@Module({
  controllers: [AdminMembersCouponsQueryController, AdminMembersCouponsCommandController],
  providers: [AdminMembersCouponsMapper, AdminMembersCouponsRepository, AdminMembersCouponsService],
  exports: [AdminMembersCouponsService],
})
export class MembersCouponsModule {}
