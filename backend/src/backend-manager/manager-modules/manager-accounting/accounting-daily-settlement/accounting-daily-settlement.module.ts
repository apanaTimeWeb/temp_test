// RESPONSIBILITY: Autonomous sub-module NestJS registration for accounting-daily-settlement (Rule 0A.2).
// FLOW: manager domain aggregator module -> AccountingDailySettlementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAccountingDailySettlementQueryController } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-controllers/manager-accounting-daily-settlement-query.controller.js';
import { ManagerAccountingDailySettlementCommandController } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-controllers/manager-accounting-daily-settlement-command.controller.js';
import { ManagerAccountingDailySettlementRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement.repository.js';
import { ManagerAccountingDailySettlementService } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-services/manager-accounting-daily-settlement.service.js';

@Module({
  controllers: [ManagerAccountingDailySettlementQueryController, ManagerAccountingDailySettlementCommandController],
  providers: [ManagerAccountingDailySettlementRepository, ManagerAccountingDailySettlementService],
  exports: [ManagerAccountingDailySettlementService],
})
export class AccountingDailySettlementModule {}
