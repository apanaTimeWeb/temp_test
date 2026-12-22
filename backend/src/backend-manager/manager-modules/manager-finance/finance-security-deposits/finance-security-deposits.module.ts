// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-security-deposits (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinanceSecurityDepositsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinanceSecurityDepositsCommandController } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-controllers/manager-finance-security-deposits-command.controller.js';
import { ManagerFinanceSecurityDepositsQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-controllers/manager-finance-security-deposits-query.controller.js';
import { ManagerFinanceSecurityDepositsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-read.repository.js';
import { ManagerFinanceSecurityDepositsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits.repository.js';
import { ManagerFinanceSecurityDepositsService } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits.service.js';

@Module({
  controllers: [ManagerFinanceSecurityDepositsQueryController, ManagerFinanceSecurityDepositsCommandController],
  providers: [
    ManagerFinanceSecurityDepositsReadRepository,
    ManagerFinanceSecurityDepositsRepository,
    ManagerFinanceSecurityDepositsService,
  ],
  exports: [ManagerFinanceSecurityDepositsService],
})
export class FinanceSecurityDepositsModule {}
