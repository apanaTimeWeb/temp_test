// RESPONSIBILITY: Autonomous NestJS sub-module definition for accounting-daily-settlement (Rule 0A.2, Rule 0E).
// FLOW: AdminAccountingDomainModule -> AccountingDailySettlementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAccountingDailySettlementCommandController } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-controllers/admin-accounting-daily-settlement-command.controller.js';
import { AdminAccountingDailySettlementQueryController } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-controllers/admin-accounting-daily-settlement-query.controller.js';
import { AdminAccountingDailySettlementReadRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-read.repository.js';
import { AdminAccountingDailySettlementRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement.repository.js';
import { AdminAccountingDailySettlementWriteRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-write.repository.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';

@Module({
  controllers: [AdminAccountingDailySettlementQueryController, AdminAccountingDailySettlementCommandController],
  providers: [
    AdminAccountingDailySettlementReadRepository,
    AdminAccountingDailySettlementWriteRepository,
    AdminAccountingDailySettlementRepository,
    AdminAccountingDailySettlementService,
  ],
  exports: [AdminAccountingDailySettlementService],
})
export class AccountingDailySettlementModule {}
