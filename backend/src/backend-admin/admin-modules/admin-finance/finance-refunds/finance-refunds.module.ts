// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-refunds.
import { Module } from '@nestjs/common';
import {
  AdminFinanceRefundsCommandController,
  AdminFinanceRefundsQueryController,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-controllers/admin-finance-refunds.controller.js';
import { AdminFinanceRefundsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';
import { AdminFinanceRefundsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds.repository.js';
import { AdminFinanceRefundsService } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-services/admin-finance-refunds.service.js';

@Module({
  controllers: [AdminFinanceRefundsQueryController, AdminFinanceRefundsCommandController],
  providers: [AdminFinanceRefundsMapper, AdminFinanceRefundsRepository, AdminFinanceRefundsService],
  exports: [AdminFinanceRefundsService],
})
export class FinanceRefundsModule {}
