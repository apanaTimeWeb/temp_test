// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-refunds.
// FLOW: admin domain aggregator module -> FinanceRefundsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminFinanceRefundsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-controllers/admin-finance-refunds-query.controller.js';
import { AdminFinanceRefundsCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-controllers/admin-finance-refunds-command.controller.js';
import { AdminFinanceRefundsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';
import { AdminFinanceRefundsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds.repository.js';
import { AdminFinanceRefundsService } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-services/admin-finance-refunds.service.js';

@Module({
  controllers: [AdminFinanceRefundsQueryController, AdminFinanceRefundsCommandController],
  providers: [AdminFinanceRefundsMapper, AdminFinanceRefundsRepository, AdminFinanceRefundsService],
  exports: [AdminFinanceRefundsService],
})
export class FinanceRefundsModule {}
