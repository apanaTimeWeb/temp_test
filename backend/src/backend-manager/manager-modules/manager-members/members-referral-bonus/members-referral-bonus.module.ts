// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-referral-bonus (Rule 0A.2).
// FLOW: manager domain aggregator module -> MembersReferralBonusModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerMembersReferralBonusQueryController } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-controllers/manager-members-referral-bonus-query.controller.js';
import { ManagerMembersReferralBonusCommandController } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-controllers/manager-members-referral-bonus-command.controller.js';
import { ManagerMembersReferralBonusRepository } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus.repository.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';

@Module({
  controllers: [ManagerMembersReferralBonusQueryController, ManagerMembersReferralBonusCommandController],
  providers: [ManagerMembersReferralBonusRepository, ManagerMembersReferralBonusService],
  exports: [ManagerMembersReferralBonusService],
})
export class MembersReferralBonusModule {}
