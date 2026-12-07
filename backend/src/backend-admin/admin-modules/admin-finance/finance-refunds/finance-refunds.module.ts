// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-refunds.
import { Module } from '@nestjs/common';
import {
  AdminFinanceRefundsCommandController,
  AdminFinanceRefundsQueryController,
} from './refunds-controllers/admin-finance-refunds.controller.ts';
import { AdminFinanceRefundsMapper } from './refunds-mappers/admin-finance-refunds.mapper.ts';
import { AdminFinanceRefundsRepository } from './refunds-repositories/admin-finance-refunds.repository.ts';
import { AdminFinanceRefundsService } from './refunds-services/admin-finance-refunds.service.ts';

@Module({
  controllers: [AdminFinanceRefundsQueryController, AdminFinanceRefundsCommandController],
  providers: [AdminFinanceRefundsMapper, AdminFinanceRefundsRepository, AdminFinanceRefundsService],
  exports: [AdminFinanceRefundsService],
})
export class FinanceRefundsModule {}
