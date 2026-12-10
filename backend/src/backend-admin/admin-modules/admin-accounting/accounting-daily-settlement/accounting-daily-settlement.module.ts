// RESPONSIBILITY: Autonomous NestJS sub-module definition for accounting-daily-settlement.
// FLOW: admin domain aggregator module -> AccountingDailySettlementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAccountingDailySettlementQueryController } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-controllers/admin-accounting-daily-settlement-query.controller.js';
import { AdminAccountingDailySettlementCommandController } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-controllers/admin-accounting-daily-settlement-command.controller.js';
import { AdminAccountingDailySettlementRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement.repository.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';

@Module({
  controllers: [AdminAccountingDailySettlementQueryController, AdminAccountingDailySettlementCommandController],
  providers: [AdminAccountingDailySettlementRepository, AdminAccountingDailySettlementService],
  exports: [AdminAccountingDailySettlementService],
})
export class AccountingDailySettlementModule {}
