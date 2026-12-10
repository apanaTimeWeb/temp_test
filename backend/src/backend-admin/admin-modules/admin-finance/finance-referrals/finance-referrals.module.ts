// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-referrals.
// FLOW: admin domain aggregator module -> FinanceReferralsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminFinanceReferralsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-controllers/admin-finance-referrals-query.controller.js';
import { AdminFinanceReferralsCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-controllers/admin-finance-referrals-command.controller.js';
import { AdminFinanceReferralsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals.repository.js';
import { AdminFinanceReferralsService } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-services/admin-finance-referrals.service.js';

@Module({
  controllers: [AdminFinanceReferralsQueryController, AdminFinanceReferralsCommandController],
  providers: [AdminFinanceReferralsRepository, AdminFinanceReferralsService],
  exports: [AdminFinanceReferralsService],
})
export class FinanceReferralsModule {}
