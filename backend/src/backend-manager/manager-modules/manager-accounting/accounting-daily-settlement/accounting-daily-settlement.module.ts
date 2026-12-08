// RESPONSIBILITY: Autonomous sub-module NestJS registration for accounting-daily-settlement (Rule 0A.2).
// FLOW: AccountingDailySettlementModule -> ManagerAccountingModule
import { Module } from '@nestjs/common';
import {
  ManagerAccountingDailySettlementCommandController,
  ManagerAccountingDailySettlementQueryController,
} from './daily-settlement-controllers/manager-accounting-daily-settlement.controller.ts';
import { ManagerAccountingDailySettlementRepository } from './daily-settlement-repositories/manager-accounting-daily-settlement.repository.ts';
import { ManagerAccountingDailySettlementService } from './daily-settlement-services/manager-accounting-daily-settlement.service.ts';

@Module({
  controllers: [ManagerAccountingDailySettlementQueryController, ManagerAccountingDailySettlementCommandController],
  providers: [ManagerAccountingDailySettlementRepository, ManagerAccountingDailySettlementService],
  exports: [ManagerAccountingDailySettlementService],
})
export class AccountingDailySettlementModule {}
