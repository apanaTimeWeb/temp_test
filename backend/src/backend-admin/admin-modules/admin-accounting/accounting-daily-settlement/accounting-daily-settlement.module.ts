// RESPONSIBILITY: Autonomous NestJS sub-module definition for accounting-daily-settlement.
import { Module } from '@nestjs/common';
import {
  AdminAccountingDailySettlementCommandController,
  AdminAccountingDailySettlementQueryController,
} from './daily-settlement-controllers/admin-accounting-daily-settlement.controller.ts';
import { AdminAccountingDailySettlementRepository } from './daily-settlement-repositories/admin-accounting-daily-settlement.repository.ts';
import { AdminAccountingDailySettlementService } from './daily-settlement-services/admin-accounting-daily-settlement.service.ts';

@Module({
  controllers: [AdminAccountingDailySettlementQueryController, AdminAccountingDailySettlementCommandController],
  providers: [AdminAccountingDailySettlementRepository, AdminAccountingDailySettlementService],
  exports: [AdminAccountingDailySettlementService],
})
export class AccountingDailySettlementModule {}
