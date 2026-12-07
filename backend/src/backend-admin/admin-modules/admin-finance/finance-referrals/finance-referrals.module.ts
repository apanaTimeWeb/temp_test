// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-referrals.
import { Module } from '@nestjs/common';
import {
  AdminFinanceReferralsCommandController,
  AdminFinanceReferralsQueryController,
} from './referrals-controllers/admin-finance-referrals.controller.ts';
import { AdminFinanceReferralsRepository } from './referrals-repositories/admin-finance-referrals.repository.ts';
import { AdminFinanceReferralsService } from './referrals-services/admin-finance-referrals.service.ts';

@Module({
  controllers: [AdminFinanceReferralsQueryController, AdminFinanceReferralsCommandController],
  providers: [AdminFinanceReferralsRepository, AdminFinanceReferralsService],
  exports: [AdminFinanceReferralsService],
})
export class FinanceReferralsModule {}
