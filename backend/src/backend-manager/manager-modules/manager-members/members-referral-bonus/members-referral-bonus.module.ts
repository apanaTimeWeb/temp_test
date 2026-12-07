// RESPONSIBILITY: Autonomous sub-module NestJS registration for members-referral-bonus (Rule 0A.2).
// FLOW: MembersReferralBonusModule -> ManagerMembersModule
import { Module } from '@nestjs/common';
import {
  ManagerMembersReferralBonusCommandController,
  ManagerMembersReferralBonusQueryController,
} from './referral-bonus-controllers/manager-members-referral-bonus.controller.ts';
import { ManagerMembersReferralBonusRepository } from './referral-bonus-repositories/manager-members-referral-bonus.repository.ts';
import { ManagerMembersReferralBonusService } from './referral-bonus-services/manager-members-referral-bonus.service.ts';

@Module({
  controllers: [ManagerMembersReferralBonusQueryController, ManagerMembersReferralBonusCommandController],
  providers: [ManagerMembersReferralBonusRepository, ManagerMembersReferralBonusService],
  exports: [ManagerMembersReferralBonusService],
})
export class MembersReferralBonusModule {}
