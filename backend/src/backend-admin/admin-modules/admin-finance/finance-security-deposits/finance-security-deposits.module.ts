// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-security-deposits.
// FLOW: admin domain aggregator module -> FinanceSecurityDepositsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminFinanceSecurityDepositsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-controllers/admin-finance-security-deposits-query.controller.js';
import { AdminFinanceSecurityDepositsCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-controllers/admin-finance-security-deposits-command.controller.js';
import { AdminFinanceSecurityDepositsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';
import { AdminFinanceSecurityDepositsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits.repository.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';

@Module({
  controllers: [AdminFinanceSecurityDepositsQueryController, AdminFinanceSecurityDepositsCommandController],
  providers: [AdminFinanceSecurityDepositsMapper, AdminFinanceSecurityDepositsRepository, AdminFinanceSecurityDepositsService],
  exports: [AdminFinanceSecurityDepositsService],
})
export class FinanceSecurityDepositsModule {}
