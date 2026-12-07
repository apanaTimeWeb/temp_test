// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-security-deposits.
import { Module } from '@nestjs/common';
import {
  AdminFinanceSecurityDepositsCommandController,
  AdminFinanceSecurityDepositsQueryController,
} from './security-deposits-controllers/admin-finance-security-deposits.controller.ts';
import { AdminFinanceSecurityDepositsMapper } from './security-deposits-mappers/admin-finance-security-deposits.mapper.ts';
import { AdminFinanceSecurityDepositsRepository } from './security-deposits-repositories/admin-finance-security-deposits.repository.ts';
import { AdminFinanceSecurityDepositsService } from './security-deposits-services/admin-finance-security-deposits.service.ts';

@Module({
  controllers: [AdminFinanceSecurityDepositsQueryController, AdminFinanceSecurityDepositsCommandController],
  providers: [AdminFinanceSecurityDepositsMapper, AdminFinanceSecurityDepositsRepository, AdminFinanceSecurityDepositsService],
  exports: [AdminFinanceSecurityDepositsService],
})
export class FinanceSecurityDepositsModule {}
